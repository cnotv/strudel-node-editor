//! Live monophonic bass-to-MIDI detection, compiled to WebAssembly for an AudioWorklet.
//!
//! The C ABI at the bottom is the whole Wasm interface: no wasm-bindgen, so the worklet can
//! instantiate the module synchronously and drive it through one shared input buffer.

mod decimate;
mod inharmonicity;
mod mpm;
mod segmenter;

pub use segmenter::{EventKind, NoteEvent, Params};

use decimate::Decimator;
use inharmonicity::{
    estimate_inharmonicity, fill_hann_window, DEFAULT_ANALYSIS_MS, LONGEST_ANALYSIS_MS,
    SHORTEST_ANALYSIS_MS,
};
use segmenter::{Reading, Segmenter, Timing, WindowAction};

const ANALYSIS_RATE: f32 = 12_000.0;
/// 64 ms at 12 kHz: a little over two periods of E1 (41.2 Hz), the lowest open string.
const WINDOW_LENGTH: usize = 768;
/// 5.3 ms at 12 kHz.
const HOP_LENGTH: usize = 64;
/// 25 ms at 12 kHz: longer than one E1 period, so the level does not ripple with the wave.
const LEVEL_LENGTH: usize = 300;

/// The pitches an instrument can sound, and the search bounds that reach them.
#[derive(Clone, Copy)]
struct Range {
    lowest_hz: f32,
    highest_hz: f32,
    lowest_midi: f32,
    highest_midi: f32,
}

/// E1, the open low string of a 4-string bass, to G4 at the 24th fret of the G string.
const BASS_RANGE: Range = Range {
    lowest_hz: 36.0,
    highest_hz: 420.0,
    lowest_midi: 28.0,
    highest_midi: 67.0,
};
/// E2, the open low string of a 6-string guitar, to E6 at the 24th fret of the high e string.
const GUITAR_RANGE: Range = Range {
    lowest_hz: 73.0,
    highest_hz: 1400.0,
    lowest_midi: 40.0,
    highest_midi: 88.0,
};
pub const INPUT_CAPACITY: usize = 4096;
const EVENT_CAPACITY: usize = 64;
const FLOATS_PER_EVENT: usize = 5;

pub struct Detector {
    decimator: Decimator,
    window: Vec<f32>,
    hop_fill: usize,
    /// Samples at the end of the window that belong to the current pluck.
    valid_length: usize,
    nsdf: Vec<f32>,
    min_lag: usize,
    max_lag: usize,
    range: Range,
    frame: u64,
    /// The latest clear pitch reading, for a tuner; `None` when silent or unclear.
    frequency: Option<f32>,
    segmenter: Segmenter,
    timing: Timing,
    params: Params,
    events: Vec<NoteEvent>,
    input: Vec<f32>,
    event_floats: Vec<f32>,
    /// Decimated samples of the sounding note, from its note on, for the inharmonicity.
    note_samples: Vec<f32>,
    note_fill: usize,
    sounding_midi: Option<u8>,
    /// B of the sounding note once measured, 0 until then.
    note_inharmonicity: f32,
    hann: Vec<f32>,
    /// Decimated samples measured per note: the delay before the string guess.
    analysis_length: usize,
}

/// Fractional MIDI pitch, so the segmenter can average readings before rounding them.
fn frequency_to_pitch(frequency: f32, a4_hz: f32, range: Range) -> Option<f32> {
    let pitch = 69.0 + 12.0 * (frequency / a4_hz).log2();
    (range.lowest_midi..=range.highest_midi)
        .contains(&pitch.round())
        .then_some(pitch)
}

fn ms_to_samples(milliseconds: f32, sample_rate: f32) -> usize {
    (milliseconds / 1000.0 * sample_rate).round() as usize
}

fn level_db(samples: &[f32]) -> f32 {
    let mean_square =
        samples.iter().map(|sample| sample * sample).sum::<f32>() / samples.len() as f32;
    10.0 * mean_square.max(1e-12).log10()
}

impl Detector {
    pub fn new(sample_rate: f32) -> Self {
        let decimator = Decimator::new(sample_rate, ANALYSIS_RATE);
        let analysis_rate = decimator.output_rate;
        let input_frames_per_sample = u64::from(decimator.factor());
        let mut detector = Self {
            min_lag: 0,
            max_lag: 0,
            range: BASS_RANGE,
            // Sized for any range, so changing instrument never allocates on the audio thread.
            nsdf: vec![0.0; WINDOW_LENGTH],
            window: vec![0.0; WINDOW_LENGTH],
            hop_fill: 0,
            valid_length: 0,
            frame: 0,
            frequency: None,
            segmenter: Segmenter::new(),
            timing: Timing {
                sample_rate,
                release_lag_frames: (LEVEL_LENGTH / 2) as u64 * input_frames_per_sample,
                onset_lag_frames: (HOP_LENGTH / 2) as u64 * input_frames_per_sample,
                pitch_lag_frames: (WINDOW_LENGTH / 4) as u64 * input_frames_per_sample,
            },
            params: Params::default(),
            events: Vec::with_capacity(EVENT_CAPACITY),
            input: vec![0.0; INPUT_CAPACITY],
            event_floats: vec![0.0; EVENT_CAPACITY * FLOATS_PER_EVENT],
            note_samples: vec![0.0; ms_to_samples(LONGEST_ANALYSIS_MS, analysis_rate)],
            note_fill: 0,
            sounding_midi: None,
            note_inharmonicity: 0.0,
            hann: vec![0.0; ms_to_samples(LONGEST_ANALYSIS_MS, analysis_rate)],
            analysis_length: 0,
            decimator,
        };
        detector.set_range(BASS_RANGE);
        detector.set_analysis_ms(DEFAULT_ANALYSIS_MS);
        detector
    }

    fn set_range(&mut self, range: Range) {
        let rate = self.decimator.output_rate;
        self.range = range;
        self.min_lag = (rate / range.highest_hz).floor() as usize;
        self.max_lag = ((rate / range.lowest_hz).ceil() as usize).min(WINDOW_LENGTH - 2);
    }

    fn set_analysis_ms(&mut self, milliseconds: f32) {
        let clamped = milliseconds.clamp(SHORTEST_ANALYSIS_MS, LONGEST_ANALYSIS_MS);
        self.analysis_length =
            ms_to_samples(clamped, self.decimator.output_rate).min(self.hann.len());
        fill_hann_window(&mut self.hann[..self.analysis_length]);
        self.note_fill = self.note_fill.min(self.analysis_length);
    }

    fn read_frequency(&mut self) -> Option<f32> {
        let analysed = &self.window[WINDOW_LENGTH - self.valid_length..];
        // ponytail: right after a pluck only part of the window is new, so low notes wait until two-thirds of a period fits; an adaptive window per register would start them sooner
        let max_lag = self.max_lag.min(self.valid_length * 2 / 3);
        mpm::estimate_pitch(
            analysed,
            self.decimator.output_rate,
            self.min_lag,
            max_lag,
            &mut self.nsdf,
        )
        .filter(|estimate| estimate.clarity >= self.params.clarity)
        .map(|estimate| estimate.frequency)
    }

    fn analyse_hop(&mut self) {
        self.valid_length = (self.valid_length + HOP_LENGTH).min(WINDOW_LENGTH);
        let level_db = level_db(&self.window[WINDOW_LENGTH - LEVEL_LENGTH..]);
        self.frequency = self
            .read_frequency()
            .filter(|_| level_db >= self.params.release_db);
        let reading = Reading {
            frame: self.frame,
            level_db,
            pitch: self
                .frequency
                .and_then(|frequency| frequency_to_pitch(frequency, self.params.a4_hz, self.range)),
        };
        let first_new_event = self.events.len();
        let action = self
            .segmenter
            .step(&reading, &self.params, &self.timing, &mut self.events);
        if action == WindowAction::RestartAtOnset {
            self.valid_length = HOP_LENGTH;
        }
        self.track_sounding_note(first_new_event);
    }

    /// Note offs carry the B measured during their note; note ons start a new measurement.
    fn track_sounding_note(&mut self, first_new_event: usize) {
        (first_new_event..self.events.len()).for_each(|index| match self.events[index].kind {
            EventKind::NoteOff => {
                self.events[index].inharmonicity = self.note_inharmonicity;
                self.sounding_midi = None;
            }
            EventKind::NoteOn => self.start_note_measurement(self.events[index].midi),
            EventKind::Inharmonicity => {}
        });
    }

    /// The pitch window already holds the start of this pluck, so the measurement starts with
    /// it rather than waiting for fresh samples.
    fn start_note_measurement(&mut self, midi: u8) {
        let start = WINDOW_LENGTH - self.valid_length;
        // One sample short of full at most, so the next sample completes a short measurement.
        let pluck_start =
            &self.window[start..start + self.valid_length.min(self.analysis_length - 1)];
        self.note_samples[..pluck_start.len()].copy_from_slice(pluck_start);
        self.note_fill = pluck_start.len();
        self.sounding_midi = Some(midi);
        self.note_inharmonicity = 0.0;
    }

    fn collect_note_sample(&mut self, sample: f32) {
        let Some(midi) = self
            .sounding_midi
            .filter(|_| self.note_fill < self.analysis_length)
        else {
            return;
        };
        self.note_samples[self.note_fill] = sample;
        self.note_fill += 1;
        if self.note_fill == self.analysis_length {
            let fundamental_guess = self.params.a4_hz * 2f32.powf((f32::from(midi) - 69.0) / 12.0);
            self.note_inharmonicity = estimate_inharmonicity(
                &self.note_samples[..self.analysis_length],
                &self.hann[..self.analysis_length],
                self.decimator.output_rate,
                fundamental_guess,
            )
            .unwrap_or(0.0);
            if self.events.len() < EVENT_CAPACITY {
                self.events.push(NoteEvent {
                    kind: EventKind::Inharmonicity,
                    midi,
                    velocity: 0.0,
                    frame: self.frame,
                    inharmonicity: self.note_inharmonicity,
                });
            }
        }
    }

    fn push_sample(&mut self, sample: f32) {
        self.frame += 1;
        let Some(decimated) = self.decimator.push(sample) else {
            return;
        };
        self.collect_note_sample(decimated);
        self.window[WINDOW_LENGTH - HOP_LENGTH + self.hop_fill] = decimated;
        self.hop_fill += 1;
        if self.hop_fill == HOP_LENGTH {
            self.analyse_hop();
            self.window.copy_within(HOP_LENGTH.., 0);
            self.hop_fill = 0;
        }
    }

    /// The latest clear pitch reading in hertz, or `None` while silent or unclear.
    pub fn frequency(&self) -> Option<f32> {
        self.frequency
    }

    /// Feeds input samples and returns the events they completed. The returned slice is only
    /// valid until the next call.
    pub fn process(&mut self, samples: &[f32]) -> &[NoteEvent] {
        self.events.clear();
        samples.iter().for_each(|&sample| self.push_sample(sample));
        &self.events
    }

    fn process_input_buffer(&mut self, frame_count: usize) -> usize {
        let call_start_frame = self.frame;
        let frame_count = frame_count.min(INPUT_CAPACITY);
        self.events.clear();
        (0..frame_count).for_each(|index| {
            let sample = self.input[index];
            self.push_sample(sample);
        });
        self.events.iter().enumerate().for_each(|(index, event)| {
            let offset = index * FLOATS_PER_EVENT;
            self.event_floats[offset] = match event.kind {
                EventKind::NoteOff => 0.0,
                EventKind::NoteOn => 1.0,
                EventKind::Inharmonicity => 2.0,
            };
            self.event_floats[offset + 1] = f32::from(event.midi);
            self.event_floats[offset + 2] = event.velocity;
            self.event_floats[offset + 3] = (event.frame as i64 - call_start_frame as i64) as f32;
            self.event_floats[offset + 4] = event.inharmonicity;
        });
        self.events.len()
    }

    /// Sets a calibration knob by its C ABI id, as `bass_midi_set_param` documents.
    pub fn set_param(&mut self, param_id: u32, value: f32) {
        let params = &mut self.params;
        match param_id {
            0 => params.gate_db = value,
            1 => params.release_db = value,
            2 => params.clarity = value,
            3 => params.stable_hops = value.max(1.0) as u32,
            4 => params.a4_hz = value,
            5 => params.min_note_ms = value,
            6 => params.repluck_jump_db = value,
            7 => self.set_analysis_ms(value),
            8 => self.set_range(if value == 1.0 {
                GUITAR_RANGE
            } else {
                BASS_RANGE
            }),
            _ => {}
        }
    }
}

/// Creates a detector for `sample_rate` and hands its ownership to the caller.
#[no_mangle]
pub extern "C" fn bass_midi_create(sample_rate: f32) -> *mut Detector {
    Box::into_raw(Box::new(Detector::new(sample_rate)))
}

/// # Safety
/// `detector` must come from `bass_midi_create` and not have been destroyed.
#[no_mangle]
pub unsafe extern "C" fn bass_midi_destroy(detector: *mut Detector) {
    drop(Box::from_raw(detector));
}

/// Where the caller writes up to `INPUT_CAPACITY` samples before `bass_midi_process`.
///
/// # Safety
/// `detector` must be live.
#[no_mangle]
pub unsafe extern "C" fn bass_midi_input_ptr(detector: *mut Detector) -> *mut f32 {
    (*detector).input.as_mut_ptr()
}

/// Runs the first `frame_count` input samples and returns how many events they produced.
/// Each event is five floats at `bass_midi_events_ptr`: kind (1 on, 0 off, 2 the sounding
/// note's inharmonicity, sent once about 85 ms after its pluck, 0 when unclear), MIDI note,
/// velocity, its frame relative to the first sample of this call (negative when the note
/// began in an earlier call), and on a note off the string's inharmonicity B measured during
/// the note (0 when the note was too short or unclear to measure).
///
/// # Safety
/// `detector` must be live.
#[no_mangle]
pub unsafe extern "C" fn bass_midi_process(detector: *mut Detector, frame_count: u32) -> u32 {
    (*detector).process_input_buffer(frame_count as usize) as u32
}

/// # Safety
/// `detector` must be live.
#[no_mangle]
pub unsafe extern "C" fn bass_midi_events_ptr(detector: *mut Detector) -> *const f32 {
    (*detector).event_floats.as_ptr()
}

/// The latest clear pitch reading in hertz, or 0 while silent or unclear.
///
/// # Safety
/// `detector` must be live.
#[no_mangle]
pub unsafe extern "C" fn bass_midi_frequency(detector: *mut Detector) -> f32 {
    (*detector).frequency.unwrap_or(0.0)
}

/// Sets a calibration knob: 0 gate dB, 1 release dB, 2 clarity, 3 stable hops, 4 A4 Hz,
/// 5 minimum note ms, 6 re-pluck jump dB, 7 how long a note is measured before its string
/// guess, in ms (40 to 400, default 85: longer is more precise and later), 8 instrument
/// (0 bass, the default; 1 guitar).
///
/// # Safety
/// `detector` must be live.
#[no_mangle]
pub unsafe extern "C" fn bass_midi_set_param(detector: *mut Detector, param_id: u32, value: f32) {
    (*detector).set_param(param_id, value);
}
