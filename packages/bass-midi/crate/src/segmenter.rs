//! Turns a stream of per-hop (level, pitch) readings into note on and note off events.

const LEVEL_HISTORY: usize = 4;
/// Readings further than this from a candidate's average start a new candidate, in semitones.
const CANDIDATE_SPREAD_SEMITONES: f32 = 0.6;
/// How far a held note's pitch must move before it can become another note, in semitones.
/// More than half, so a note played a little sharp or flat cannot flicker to its neighbour.
const PITCH_CHANGE_SEMITONES: f32 = 0.75;
const SEMITONES_PER_OCTAVE: u8 = 12;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum EventKind {
    NoteOn,
    NoteOff,
    /// The sounding note's inharmonicity, once enough of it has been heard to measure.
    Inharmonicity,
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct NoteEvent {
    pub kind: EventKind,
    pub midi: u8,
    pub velocity: f32,
    /// Input frame the event happened at, counted from when the detector was created.
    pub frame: u64,
    /// On a note off, the inharmonicity B measured while it sounded; 0 when unmeasured.
    pub inharmonicity: f32,
}

#[derive(Clone, Copy, Debug)]
pub struct Params {
    /// Level a silent string must rise above before a note can start, in dBFS.
    pub gate_db: f32,
    /// Level a sounding note must fall below to end; lower than the gate, for hysteresis.
    pub release_db: f32,
    /// Lowest McLeod clarity (0 to 1) a pitch reading needs to count.
    pub clarity: f32,
    /// Consecutive hops a semitone must hold before it becomes a note.
    pub stable_hops: u32,
    pub a4_hz: f32,
    /// Shortest note a re-pluck may cut off, in milliseconds.
    pub min_note_ms: f32,
    /// Level rise across a few hops that counts as a new pluck of a held note, in dB.
    pub repluck_jump_db: f32,
}

impl Default for Params {
    fn default() -> Self {
        Self {
            gate_db: -45.0,
            release_db: -55.0,
            clarity: 0.8,
            stable_hops: 3,
            a4_hz: 440.0,
            min_note_ms: 60.0,
            repluck_jump_db: 6.0,
        }
    }
}

#[derive(Clone, Copy)]
struct ActiveNote {
    midi: u8,
    onset_frame: u64,
}

#[derive(Clone, Copy)]
struct Candidate {
    pitch_sum: f32,
    hop_count: u32,
    start_frame: u64,
}

impl Candidate {
    fn mean_pitch(&self) -> f32 {
        self.pitch_sum / self.hop_count as f32
    }

    fn midi(&self) -> u8 {
        self.mean_pitch().round() as u8
    }
}

/// One analysis hop as the segmenter sees it.
pub struct Reading {
    pub frame: u64,
    pub level_db: f32,
    /// Fractional MIDI pitch, or `None` when no clear pitch was read.
    pub pitch: Option<f32>,
}

/// What the detector must do to its analysis window after a step.
#[derive(PartialEq, Eq)]
pub enum WindowAction {
    Keep,
    /// A new pluck started: forget the samples before it so the old note cannot leak into
    /// the next pitch reading.
    RestartAtOnset,
}

pub struct Timing {
    pub sample_rate: f32,
    /// How far behind real time a level reading lags a mute, in input frames.
    pub release_lag_frames: u64,
    /// How far behind real time a level reading lags a pluck, in input frames.
    pub onset_lag_frames: u64,
    /// How far behind real time a pitch reading lags a legato note change, in input frames.
    pub pitch_lag_frames: u64,
}

pub struct Segmenter {
    active: Option<ActiveNote>,
    candidate: Option<Candidate>,
    rise_frame: Option<u64>,
    peak_level_db: f32,
    level_history: [f32; LEVEL_HISTORY],
    history_position: usize,
}

fn velocity_from_level(peak_level_db: f32, gate_db: f32) -> f32 {
    ((peak_level_db - gate_db) / -gate_db).clamp(0.05, 1.0)
}

impl Segmenter {
    pub fn new() -> Self {
        Self {
            active: None,
            candidate: None,
            rise_frame: None,
            peak_level_db: f32::NEG_INFINITY,
            level_history: [f32::NEG_INFINITY; LEVEL_HISTORY],
            history_position: 0,
        }
    }

    fn record_level(&mut self, level_db: f32) -> f32 {
        let oldest_level_db = self.level_history[self.history_position];
        self.level_history[self.history_position] = level_db;
        self.history_position = (self.history_position + 1) % LEVEL_HISTORY;
        level_db - oldest_level_db
    }

    /// Averages readings that stay close together, returning the candidate once it has held
    /// for `stable_hops`. Averaging before rounding keeps a note played a little sharp from
    /// reading as the semitone above.
    fn track_candidate(&mut self, pitch: f32, frame: u64, stable_hops: u32) -> Option<Candidate> {
        let candidate = match self.candidate {
            Some(current) if (pitch - current.mean_pitch()).abs() < CANDIDATE_SPREAD_SEMITONES => {
                Candidate {
                    pitch_sum: current.pitch_sum + pitch,
                    hop_count: current.hop_count + 1,
                    ..current
                }
            }
            _ => Candidate {
                pitch_sum: pitch,
                hop_count: 1,
                start_frame: frame,
            },
        };
        self.candidate = Some(candidate);
        (candidate.hop_count >= stable_hops).then_some(candidate)
    }

    fn end_note(&mut self, note: ActiveNote, frame: u64, events: &mut Vec<NoteEvent>) {
        events.push(NoteEvent {
            kind: EventKind::NoteOff,
            midi: note.midi,
            velocity: 0.0,
            frame: frame.max(note.onset_frame + 1),
            inharmonicity: 0.0,
        });
        self.active = None;
        self.candidate = None;
    }

    fn start_note(&mut self, midi: u8, frame: u64, velocity: f32, events: &mut Vec<NoteEvent>) {
        events.push(NoteEvent {
            kind: EventKind::NoteOn,
            midi,
            velocity,
            frame,
            inharmonicity: 0.0,
        });
        self.active = Some(ActiveNote {
            midi,
            onset_frame: frame,
        });
        self.candidate = None;
        self.rise_frame = None;
        self.peak_level_db = f32::NEG_INFINITY;
    }

    fn step_active(
        &mut self,
        note: ActiveNote,
        reading: &Reading,
        level_jump_db: f32,
        params: &Params,
        timing: &Timing,
        events: &mut Vec<NoteEvent>,
    ) -> WindowAction {
        if reading.level_db < params.release_db {
            self.end_note(
                note,
                reading.frame.saturating_sub(timing.release_lag_frames),
                events,
            );
            return WindowAction::Keep;
        }
        let min_note_frames = (params.min_note_ms / 1000.0 * timing.sample_rate) as u64;
        if level_jump_db >= params.repluck_jump_db
            && reading.frame - note.onset_frame >= min_note_frames
        {
            let pluck_frame = reading.frame.saturating_sub(timing.onset_lag_frames);
            self.end_note(note, pluck_frame, events);
            self.rise_frame = Some(pluck_frame);
            self.peak_level_db = reading.level_db;
            return WindowAction::RestartAtOnset;
        }
        let note_age_frames = reading.frame - note.onset_frame;
        // A legato change needs the string still ringing, the note past its first moments, and
        // a clear move; a fading string's octave harmonic is not a new note.
        let changed_pitch = reading
            .pitch
            .filter(|&pitch| (pitch - f32::from(note.midi)).abs() >= PITCH_CHANGE_SEMITONES)
            .filter(|_| reading.level_db >= params.gate_db && note_age_frames >= min_note_frames);
        match changed_pitch {
            Some(pitch) => {
                if let Some(candidate) =
                    self.track_candidate(pitch, reading.frame, params.stable_hops)
                {
                    let midi = candidate.midi();
                    if midi == note.midi || midi.abs_diff(note.midi) == SEMITONES_PER_OCTAVE {
                        self.candidate = None;
                        return WindowAction::Keep;
                    }
                    let change_frame = candidate
                        .start_frame
                        .saturating_sub(timing.pitch_lag_frames)
                        .max(note.onset_frame + 1);
                    self.end_note(note, change_frame, events);
                    let velocity = velocity_from_level(reading.level_db, params.gate_db);
                    self.start_note(midi, change_frame, velocity, events);
                }
            }
            None => self.candidate = None,
        }
        WindowAction::Keep
    }

    fn step_idle(
        &mut self,
        reading: &Reading,
        params: &Params,
        timing: &Timing,
        events: &mut Vec<NoteEvent>,
    ) -> WindowAction {
        if reading.level_db < params.gate_db {
            self.rise_frame = None;
            self.candidate = None;
            self.peak_level_db = f32::NEG_INFINITY;
            return WindowAction::Keep;
        }
        self.peak_level_db = self.peak_level_db.max(reading.level_db);
        let action = if self.rise_frame.is_none() {
            self.rise_frame = Some(reading.frame.saturating_sub(timing.onset_lag_frames));
            WindowAction::RestartAtOnset
        } else {
            WindowAction::Keep
        };
        match reading.pitch {
            Some(pitch) => {
                if let Some(candidate) =
                    self.track_candidate(pitch, reading.frame, params.stable_hops)
                {
                    let onset_frame = self.rise_frame.unwrap_or(reading.frame);
                    let velocity = velocity_from_level(self.peak_level_db, params.gate_db);
                    self.start_note(candidate.midi(), onset_frame, velocity, events);
                }
            }
            None => self.candidate = None,
        }
        action
    }

    pub fn step(
        &mut self,
        reading: &Reading,
        params: &Params,
        timing: &Timing,
        events: &mut Vec<NoteEvent>,
    ) -> WindowAction {
        let level_jump_db = self.record_level(reading.level_db);
        match self.active {
            Some(note) => self.step_active(note, reading, level_jump_db, params, timing, events),
            None => self.step_idle(reading, params, timing, events),
        }
    }
}
