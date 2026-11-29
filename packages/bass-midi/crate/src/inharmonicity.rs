//! Inharmonicity of a stiff string: its partials sit sharp of exact multiples, at
//! f_n = n f0 sqrt(1 + B n^2). B is large on a thick string stopped short and small on a thin
//! long one, so it tells apart the strings that can sound the same pitch.

use std::f64::consts::TAU;

/// Default stretch of a note measured, counted from the pluck: short enough to guess the string
/// while the note is young, long enough to place partial 10 of A2 to about a hertz.
pub const DEFAULT_ANALYSIS_MS: f32 = 85.0;
/// The buffers are sized for this, so a longer measurement never allocates on the audio thread.
pub const LONGEST_ANALYSIS_MS: f32 = 400.0;
/// Below this the window cannot part the partials of the lowest notes.
pub const SHORTEST_ANALYSIS_MS: f32 = 40.0;
const HIGHEST_PARTIAL: usize = 12;
const FUNDAMENTAL_SPREAD: f64 = 0.03;
/// How far from its prediction a partial may sit. Ten times the step between neighbouring
/// partials' predictions for the stiffest bass string, far below the gap to the next partial.
const PARTIAL_SPREAD: f64 = 0.015;
/// Grid points per FFT bin while searching for a peak.
const SEARCH_STEPS_PER_BIN: f64 = 4.0;
/// Partials weaker than the strongest by more than this power ratio (50 dB) are noise.
const WEAKEST_POWER_RATIO: f64 = 1e-5;
const FEWEST_PARTIALS: u32 = 4;

/// Writes Hann weights over the whole slice, in place so a new length allocates nothing.
pub fn fill_hann_window(window: &mut [f32]) {
    let last_index = (window.len() - 1) as f64;
    window.iter_mut().enumerate().for_each(|(index, weight)| {
        *weight = (0.5 - 0.5 * (TAU * index as f64 / last_index).cos()) as f32;
    });
}

/// Power of the windowed signal at one frequency, by the Goertzel recurrence.
fn power_at(samples: &[f32], window: &[f32], sample_rate: f64, frequency: f64) -> f64 {
    let coefficient = 2.0 * (TAU * frequency / sample_rate).cos();
    let (latest, previous) =
        samples
            .iter()
            .zip(window)
            .fold((0.0, 0.0), |(latest, previous), (&sample, &weight)| {
                (
                    f64::from(sample * weight) + coefficient * latest - previous,
                    latest,
                )
            });
    latest * latest + previous * previous - coefficient * latest * previous
}

struct Peak {
    frequency: f64,
    power: f64,
}

/// The strongest peak within `spread` of `centre`, refined between grid points by a parabola
/// through the log powers. `None` when the strongest point is the edge of the search.
fn find_peak(
    samples: &[f32],
    window: &[f32],
    sample_rate: f64,
    centre: f64,
    spread: f64,
) -> Option<Peak> {
    let step = sample_rate / samples.len() as f64 / SEARCH_STEPS_PER_BIN;
    let half_width = ((centre * spread / step).ceil() as i32).max(2);
    let power_at_step =
        |offset: f64| power_at(samples, window, sample_rate, centre + offset * step);
    let (best_offset, best_power) = (-half_width..=half_width)
        .map(|offset| (offset, power_at_step(f64::from(offset))))
        .max_by(|left, right| left.1.total_cmp(&right.1))?;
    if best_offset.abs() == half_width || best_power <= 0.0 {
        return None;
    }
    let below = power_at_step(f64::from(best_offset - 1))
        .max(f64::MIN_POSITIVE)
        .ln();
    let above = power_at_step(f64::from(best_offset + 1))
        .max(f64::MIN_POSITIVE)
        .ln();
    let middle = best_power.ln();
    let curvature = below - 2.0 * middle + above;
    let refinement = if curvature < 0.0 {
        0.5 * (below - above) / curvature
    } else {
        0.0
    };
    Some(Peak {
        frequency: centre + (f64::from(best_offset) + refinement) * step,
        power: best_power,
    })
}

/// Least squares of (f_n / n)^2 against n^2: the intercept is f0^2 and the slope f0^2 B.
#[derive(Default)]
struct PartialFit {
    count: u32,
    sum_x: f64,
    sum_y: f64,
    sum_xx: f64,
    sum_xy: f64,
    strongest_power: f64,
}

impl PartialFit {
    fn add(&mut self, partial: f64, peak: &Peak) {
        let x = partial * partial;
        let y = (peak.frequency / partial).powi(2);
        self.count += 1;
        self.sum_x += x;
        self.sum_y += y;
        self.sum_xx += x * x;
        self.sum_xy += x * y;
        self.strongest_power = self.strongest_power.max(peak.power);
    }

    /// (intercept, slope); the slope is 0 until two partials are in.
    fn line(&self) -> (f64, f64) {
        let count = f64::from(self.count);
        let spread = count * self.sum_xx - self.sum_x * self.sum_x;
        if self.count < 2 || spread <= 0.0 {
            return (self.sum_y / count, 0.0);
        }
        let slope = (count * self.sum_xy - self.sum_x * self.sum_y) / spread;
        ((self.sum_y - slope * self.sum_x) / count, slope)
    }

    fn predict(&self, partial: f64) -> f64 {
        let (intercept, slope) = self.line();
        partial * (intercept + slope * partial * partial).max(0.0).sqrt()
    }
}

/// Estimates B from a sustained stretch of one note. Each partial is searched for near where
/// the partials found so far predict it, so the growing sharpness never loses the track.
/// Returns `None` when fewer than four partials stand clear of the noise.
pub fn estimate_inharmonicity(
    samples: &[f32],
    window: &[f32],
    sample_rate: f32,
    fundamental_guess: f32,
) -> Option<f32> {
    let sample_rate = f64::from(sample_rate);
    let fundamental = find_peak(
        samples,
        window,
        sample_rate,
        f64::from(fundamental_guess),
        FUNDAMENTAL_SPREAD,
    )?;
    let mut fit = PartialFit::default();
    fit.add(1.0, &fundamental);
    (2..=HIGHEST_PARTIAL)
        .map(|partial| partial as f64)
        .take_while(|partial| partial * fundamental.frequency < sample_rate * 0.4)
        .for_each(|partial| {
            let centre = fit.predict(partial);
            if let Some(peak) = find_peak(samples, window, sample_rate, centre, PARTIAL_SPREAD)
                .filter(|peak| peak.power >= fit.strongest_power * WEAKEST_POWER_RATIO)
            {
                fit.add(partial, &peak);
            }
        });
    let (intercept, slope) = fit.line();
    (fit.count >= FEWEST_PARTIALS && intercept > 0.0).then(|| (slope / intercept) as f32)
}
