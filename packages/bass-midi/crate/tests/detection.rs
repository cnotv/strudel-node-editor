use bass_midi::{Detector, EventKind, NoteEvent};
use std::f32::consts::TAU;

const SAMPLE_RATE: f32 = 48_000.0;
const RENDER_QUANTUM: usize = 128;

fn midi_to_frequency(midi_note: u8) -> f32 {
    440.0 * 2f32.powf((f32::from(midi_note) - 69.0) / 12.0)
}

fn seconds_to_frames(seconds: f32) -> usize {
    (seconds * SAMPLE_RATE).round() as usize
}

/// A band-limited sawtooth with a plucked-string envelope: fast attack, exponential decay.
fn pluck(midi_note: u8, duration_seconds: f32, amplitude: f32) -> Vec<f32> {
    let frequency = midi_to_frequency(midi_note);
    let harmonic_count = ((SAMPLE_RATE / 2.0 / frequency) as usize).min(24);
    let attack_frames = seconds_to_frames(0.002) as f32;
    (0..seconds_to_frames(duration_seconds))
        .map(|frame_index| {
            let time = frame_index as f32 / SAMPLE_RATE;
            let envelope = (frame_index as f32 / attack_frames).min(1.0) * (-time * 2.5).exp();
            let wave: f32 = (1..=harmonic_count)
                .map(|harmonic| (TAU * frequency * harmonic as f32 * time).sin() / harmonic as f32)
                .sum();
            amplitude * envelope * wave * 0.6
        })
        .collect()
}

fn sine(midi_note: u8, duration_seconds: f32, amplitude: f32) -> Vec<f32> {
    let frequency = midi_to_frequency(midi_note);
    (0..seconds_to_frames(duration_seconds))
        .map(|frame_index| amplitude * (TAU * frequency * frame_index as f32 / SAMPLE_RATE).sin())
        .collect()
}

fn silence(duration_seconds: f32) -> Vec<f32> {
    vec![0.0; seconds_to_frames(duration_seconds)]
}

/// Deterministic white noise from a linear congruential generator, so the test never flakes.
fn noise(duration_seconds: f32, amplitude: f32) -> Vec<f32> {
    (0..seconds_to_frames(duration_seconds))
        .scan(12_345u32, |generator_state, _| {
            *generator_state = generator_state
                .wrapping_mul(1_664_525)
                .wrapping_add(1_013_904_223);
            Some(amplitude * ((*generator_state >> 8) as f32 / (1u32 << 24) as f32 * 2.0 - 1.0))
        })
        .collect()
}

fn run_detector(signal: &[f32]) -> Vec<NoteEvent> {
    let mut detector = Detector::new(SAMPLE_RATE);
    signal
        .chunks(RENDER_QUANTUM)
        .flat_map(|render_quantum| detector.process(render_quantum).to_vec())
        .collect()
}

fn note_ons(events: &[NoteEvent]) -> Vec<&NoteEvent> {
    events
        .iter()
        .filter(|event| event.kind == EventKind::NoteOn)
        .collect()
}

fn frame_to_seconds(frame: u64) -> f32 {
    frame as f32 / SAMPLE_RATE
}

#[test]
fn detects_each_string_range_note_without_octave_errors() {
    [28u8, 33, 38, 43, 55, 67].iter().for_each(|&midi_note| {
        let signal = [silence(0.1), pluck(midi_note, 0.6, 0.5), silence(0.2)].concat();
        let onsets: Vec<u8> = note_ons(&run_detector(&signal))
            .iter()
            .map(|event| event.midi)
            .collect();
        assert_eq!(
            onsets,
            vec![midi_note],
            "sawtooth pluck at MIDI {midi_note}"
        );
    });
}

#[test]
fn detects_pure_sines_across_the_range() {
    [28u8, 40, 52, 67].iter().for_each(|&midi_note| {
        let signal = [silence(0.1), sine(midi_note, 0.5, 0.3), silence(0.2)].concat();
        let onsets: Vec<u8> = note_ons(&run_detector(&signal))
            .iter()
            .map(|event| event.midi)
            .collect();
        assert_eq!(onsets, vec![midi_note], "sine at MIDI {midi_note}");
    });
}

#[test]
fn segments_a_pluck_sequence_with_accurate_timing() {
    let plucks: [(u8, f32); 4] = [(28, 0.5), (31, 0.4), (33, 0.4), (33, 0.5)];
    let signal: Vec<f32> = [silence(0.2)]
        .into_iter()
        .chain(
            plucks
                .iter()
                .map(|&(midi_note, duration)| pluck(midi_note, duration, 0.5)),
        )
        .chain([silence(0.3)])
        .collect::<Vec<_>>()
        .concat();
    let expected_onsets: Vec<f32> = plucks
        .iter()
        .scan(0.2f32, |onset_seconds, &(_, duration)| {
            let this_onset = *onset_seconds;
            *onset_seconds += duration;
            Some(this_onset)
        })
        .collect();

    let events = run_detector(&signal);
    let onsets = note_ons(&events);

    assert_eq!(
        onsets.iter().map(|event| event.midi).collect::<Vec<_>>(),
        plucks
            .iter()
            .map(|&(midi_note, _)| midi_note)
            .collect::<Vec<_>>(),
        "events: {events:?}"
    );
    onsets
        .iter()
        .zip(&expected_onsets)
        .for_each(|(event, expected_seconds)| {
            let error_seconds = (frame_to_seconds(event.frame) - expected_seconds).abs();
            assert!(
                error_seconds < 0.025,
                "onset of MIDI {} off by {error_seconds}s",
                event.midi
            );
        });
    assert!(onsets
        .iter()
        .all(|event| event.velocity > 0.0 && event.velocity <= 1.0));
}

#[test]
fn ends_the_last_note_when_the_string_is_muted() {
    let signal = [silence(0.1), pluck(28, 0.5, 0.5), silence(0.4)].concat();
    let events = run_detector(&signal);
    let note_off = events
        .iter()
        .find(|event| event.kind == EventKind::NoteOff)
        .expect("a note off");
    let error_seconds = (frame_to_seconds(note_off.frame) - 0.6).abs();
    assert!(
        error_seconds < 0.04,
        "note off at {}s",
        frame_to_seconds(note_off.frame)
    );
}

#[test]
fn every_note_on_is_closed_by_a_note_off() {
    let signal = [
        silence(0.1),
        pluck(40, 0.3, 0.5),
        pluck(43, 0.3, 0.5),
        silence(0.3),
    ]
    .concat();
    let events = run_detector(&signal);
    let kinds: Vec<EventKind> = events
        .iter()
        .map(|event| event.kind)
        .filter(|kind| *kind != EventKind::Inharmonicity)
        .collect();
    assert_eq!(
        kinds,
        vec![
            EventKind::NoteOn,
            EventKind::NoteOff,
            EventKind::NoteOn,
            EventKind::NoteOff
        ],
        "events: {events:?}"
    );
}

#[test]
fn stays_quiet_on_silence_and_low_noise() {
    assert!(run_detector(&silence(1.0)).is_empty());
    assert!(run_detector(&noise(1.0, 0.003)).is_empty());
}

/// One plucked string whose pitch steps up a whole tone without a new attack, as in a
/// hammer-on or a slide.
fn legato(first_note: u8, second_note: u8, change_seconds: f32, duration_seconds: f32) -> Vec<f32> {
    let (first_frequency, second_frequency) = (
        midi_to_frequency(first_note),
        midi_to_frequency(second_note),
    );
    (0..seconds_to_frames(duration_seconds))
        .scan(0.0f32, |phase, frame_index| {
            let time = frame_index as f32 / SAMPLE_RATE;
            let frequency = if time < change_seconds {
                first_frequency
            } else {
                second_frequency
            };
            *phase = (*phase + frequency / SAMPLE_RATE).fract();
            let envelope = (frame_index as f32 / 96.0).min(1.0) * (-time * 1.5).exp();
            let wave: f32 = (1..=12)
                .map(|harmonic| (TAU * *phase * harmonic as f32).sin() / harmonic as f32)
                .sum();
            Some(0.3 * envelope * wave)
        })
        .collect()
}

#[test]
fn follows_a_legato_pitch_change_without_a_new_pluck() {
    let signal = [silence(0.1), legato(33, 35, 0.3, 0.7), silence(0.3)].concat();
    let events = run_detector(&signal);
    let onsets = note_ons(&events);
    assert_eq!(
        onsets.iter().map(|event| event.midi).collect::<Vec<_>>(),
        vec![33, 35],
        "events: {events:?}"
    );
    let error_seconds = (frame_to_seconds(onsets[1].frame) - 0.4).abs();
    assert!(
        error_seconds < 0.03,
        "legato change off by {error_seconds}s"
    );
}

fn cents_between(frequency: f32, reference: f32) -> f32 {
    1200.0 * (frequency / reference).log2()
}

#[test]
fn reads_a_slightly_flat_open_string_to_within_two_cents() {
    let flat_e_hz = midi_to_frequency(28) * 2f32.powf(-15.0 / 1200.0);
    let frame_count = seconds_to_frames(0.6);
    let signal: Vec<f32> = (0..frame_count)
        .map(|frame_index| {
            let time = frame_index as f32 / SAMPLE_RATE;
            (1..=8)
                .map(|harmonic| {
                    0.2 * (TAU * flat_e_hz * harmonic as f32 * time).sin() / harmonic as f32
                })
                .sum()
        })
        .collect();
    let mut detector = Detector::new(SAMPLE_RATE);
    signal.chunks(RENDER_QUANTUM).for_each(|render_quantum| {
        detector.process(render_quantum);
    });
    let frequency = detector.frequency().expect("a pitch reading");
    assert!(
        cents_between(frequency, flat_e_hz).abs() < 2.0,
        "read {frequency} Hz for {flat_e_hz} Hz"
    );
}

#[test]
fn has_no_pitch_reading_in_silence() {
    let mut detector = Detector::new(SAMPLE_RATE);
    detector.process(&silence(0.3));
    assert_eq!(detector.frequency(), None);
}

/// A held note whose pitch wobbles around a point 45 cents sharp, crossing the half-way mark
/// to the next semitone on every swing. It starts on the flat side, so the onset is clear.
fn sharp_wobbling_note(midi_note: u8, duration_seconds: f32) -> Vec<f32> {
    let centre_hz = midi_to_frequency(midi_note) * 2f32.powf(45.0 / 1200.0);
    (0..seconds_to_frames(duration_seconds))
        .scan(0.0f32, |phase, frame_index| {
            let time = frame_index as f32 / SAMPLE_RATE;
            let wobble_cents = -12.0 * (TAU * 5.0 * time).sin();
            *phase = (*phase + centre_hz * 2f32.powf(wobble_cents / 1200.0) / SAMPLE_RATE).fract();
            let envelope = (frame_index as f32 / 96.0).min(1.0) * (-time * 1.5).exp();
            let wave: f32 = (1..=8)
                .map(|harmonic| (TAU * *phase * harmonic as f32).sin() / harmonic as f32)
                .sum();
            Some(0.3 * envelope * wave)
        })
        .collect()
}

/// A pluck whose fundamental dies away faster than its second harmonic, as a real string's
/// tail does, so late in the note the octave above is the strongest partial.
fn fading_fundamental_pluck(midi_note: u8, duration_seconds: f32) -> Vec<f32> {
    let frequency = midi_to_frequency(midi_note);
    (0..seconds_to_frames(duration_seconds))
        .map(|frame_index| {
            let time = frame_index as f32 / SAMPLE_RATE;
            let attack = (frame_index as f32 / 96.0).min(1.0);
            let fundamental = (-time * 9.0).exp() * (TAU * frequency * time).sin();
            let second = 0.5 * (-time * 1.2).exp() * (TAU * 2.0 * frequency * time).sin();
            let third = 0.2 * (-time * 3.0).exp() * (TAU * 3.0 * frequency * time).sin();
            0.4 * attack * (fundamental + second + third)
        })
        .collect()
}

#[test]
fn holds_one_note_through_a_wobble_near_the_next_semitone() {
    let signal = [silence(0.1), sharp_wobbling_note(29, 1.0), silence(0.3)].concat();
    let events = run_detector(&signal);
    assert_eq!(
        note_ons(&events)
            .iter()
            .map(|event| event.midi)
            .collect::<Vec<_>>(),
        vec![29],
        "events: {events:?}"
    );
}

#[test]
fn does_not_jump_an_octave_as_the_fundamental_fades() {
    let signal = [
        silence(0.1),
        fading_fundamental_pluck(29, 1.2),
        silence(0.3),
    ]
    .concat();
    let events = run_detector(&signal);
    assert_eq!(
        note_ons(&events)
            .iter()
            .map(|event| event.midi)
            .collect::<Vec<_>>(),
        vec![29],
        "events: {events:?}"
    );
}

/// A stiff string: partial n sits at n f0 sqrt(1 + B n^2), and higher partials die faster.
fn stiff_string_pluck(midi_note: u8, inharmonicity: f32, duration_seconds: f32) -> Vec<f32> {
    let fundamental = midi_to_frequency(midi_note);
    let partials: Vec<(f32, f32, f32)> = (1..=16)
        .map(|partial| {
            let partial = partial as f32;
            let frequency =
                partial * fundamental * (1.0 + inharmonicity * partial * partial).sqrt();
            (frequency, 1.0 / partial, 1.5 + 0.8 * partial)
        })
        .filter(|(frequency, _, _)| *frequency < SAMPLE_RATE * 0.45)
        .collect();
    let attack_frames = seconds_to_frames(0.002) as f32;
    (0..seconds_to_frames(duration_seconds))
        .map(|frame_index| {
            let time = frame_index as f32 / SAMPLE_RATE;
            let attack = (frame_index as f32 / attack_frames).min(1.0);
            let wave: f32 = partials
                .iter()
                .map(|(frequency, amplitude, decay)| {
                    amplitude * (-decay * time).exp() * (TAU * frequency * time).sin()
                })
                .sum();
            0.4 * attack * wave
        })
        .collect()
}

fn measured_inharmonicity(signal: &[f32]) -> f32 {
    run_detector(signal)
        .iter()
        .find(|event| event.kind == EventKind::NoteOff)
        .map(|event| event.inharmonicity)
        .expect("the note ends")
}

fn with_noise(signal: Vec<f32>, amplitude: f32) -> Vec<f32> {
    let duration_seconds = signal.len() as f32 / SAMPLE_RATE;
    signal
        .iter()
        .zip(noise(duration_seconds, amplitude))
        .map(|(sample, noise_sample)| sample + noise_sample)
        .collect()
}

/// A2 (MIDI 45) on each string, low first: E17, A12, D7, G2. The open-string values are
/// plausible for a roundwound set, and B grows as 2^(fret / 6) as the string is stopped shorter.
const A2_CANDIDATE_INHARMONICITY: [f32; 4] =
    [2.5e-4 * 7.127, 1.0e-4 * 4.0, 4.0e-5 * 2.245, 1.6e-5 * 1.26];

fn closest_candidate(measured: f32) -> usize {
    A2_CANDIDATE_INHARMONICITY
        .iter()
        .map(|candidate| (measured / candidate).ln().abs())
        .enumerate()
        .min_by(|left, right| left.1.total_cmp(&right.1))
        .map(|(index, _)| index)
        .expect("four candidates")
}

#[test]
fn measures_the_inharmonicity_of_a_sustained_stiff_string() {
    A2_CANDIDATE_INHARMONICITY
        .iter()
        .for_each(|&inharmonicity| {
            let signal = [stiff_string_pluck(45, inharmonicity, 0.8), silence(0.3)].concat();
            let measured = measured_inharmonicity(&signal);
            assert!(
                (measured / inharmonicity - 1.0).abs() < 0.15,
                "B {inharmonicity:e} measured as {measured:e}"
            );
        });
}

#[test]
fn tells_the_string_of_one_pitch_apart_by_its_inharmonicity() {
    A2_CANDIDATE_INHARMONICITY
        .iter()
        .enumerate()
        .for_each(|(string_index, &inharmonicity)| {
            let signal = with_noise(
                [stiff_string_pluck(45, inharmonicity, 0.8), silence(0.3)].concat(),
                0.003,
            );
            assert_eq!(
                closest_candidate(measured_inharmonicity(&signal)),
                string_index,
                "string {string_index}"
            );
        });
}

#[test]
fn reports_the_inharmonicity_while_the_note_still_sounds() {
    let events = run_detector(&[stiff_string_pluck(45, 4.0e-4, 0.8), silence(0.3)].concat());
    let kinds: Vec<EventKind> = events.iter().map(|event| event.kind).collect();
    assert_eq!(
        kinds,
        [
            EventKind::NoteOn,
            EventKind::Inharmonicity,
            EventKind::NoteOff
        ]
    );
    assert_eq!(events[1].midi, 45);
    assert_eq!(events[1].inharmonicity, events[2].inharmonicity);
    assert!(frame_to_seconds(events[1].frame) < 0.3);
}

#[test]
fn measures_for_as_long_as_asked_before_the_string_guess() {
    let signal = [stiff_string_pluck(45, 4.0e-4, 0.8), silence(0.3)].concat();
    [(50.0, 0.05), (200.0, 0.2)]
        .iter()
        .for_each(|&(analysis_ms, expected_seconds)| {
            let mut detector = Detector::new(SAMPLE_RATE);
            detector.set_param(7, analysis_ms);
            let measured = signal
                .chunks(RENDER_QUANTUM)
                .flat_map(|render_quantum| detector.process(render_quantum).to_vec())
                .find(|event| event.kind == EventKind::Inharmonicity)
                .expect("the note is measured");
            assert!(
                (frame_to_seconds(measured.frame) - expected_seconds).abs() < 0.02,
                "{analysis_ms} ms measured at {} s",
                frame_to_seconds(measured.frame)
            );
            assert!((measured.inharmonicity / 4.0e-4 - 1.0).abs() < 0.3);
        });
}

#[test]
fn reports_no_inharmonicity_for_a_note_too_short_to_measure() {
    let signal = [stiff_string_pluck(45, 4.0e-4, 0.03), silence(0.3)].concat();
    assert_eq!(measured_inharmonicity(&signal), 0.0);
}

fn run_guitar_detector(signal: &[f32]) -> Vec<NoteEvent> {
    let mut detector = Detector::new(SAMPLE_RATE);
    detector.set_param(INSTRUMENT_PARAM, 1.0);
    signal
        .chunks(RENDER_QUANTUM)
        .flat_map(|render_quantum| detector.process(render_quantum).to_vec())
        .collect()
}

const INSTRUMENT_PARAM: u32 = 8;

#[test]
fn detects_guitar_range_notes_without_octave_errors() {
    [40u8, 45, 50, 55, 59, 64, 69, 76, 81, 86, 88]
        .iter()
        .for_each(|&midi_note| {
            let signal = [silence(0.1), pluck(midi_note, 0.6, 0.5), silence(0.2)].concat();
            let onsets: Vec<u8> = note_ons(&run_guitar_detector(&signal))
                .iter()
                .map(|event| event.midi)
                .collect();
            assert_eq!(onsets, vec![midi_note], "guitar pluck at MIDI {midi_note}");
        });
}
