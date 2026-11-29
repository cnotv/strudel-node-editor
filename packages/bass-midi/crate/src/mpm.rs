//! McLeod pitch method (MPM): the normalised square difference function (NSDF) of a window,
//! then the first "key maximum" close to the highest one. Taking the first rather than the
//! highest is what keeps strong bass harmonics from reading as the wrong octave.

const KEY_MAXIMUM_RATIO: f32 = 0.9;
const MAX_KEY_MAXIMA: usize = 32;

#[derive(Clone, Copy, Debug)]
pub struct PitchEstimate {
    pub frequency: f32,
    pub clarity: f32,
}

fn fill_nsdf(window: &[f32], max_lag: usize, nsdf: &mut [f32]) {
    nsdf[..=max_lag]
        .iter_mut()
        .enumerate()
        .for_each(|(lag, value)| {
            let (correlation, energy) = window[..window.len() - lag]
                .iter()
                .zip(&window[lag..])
                .fold(
                    (0.0f32, 0.0f32),
                    |(correlation, energy), (&early, &late)| {
                        (
                            correlation + early * late,
                            energy + early * early + late * late,
                        )
                    },
                );
            *value = if energy > 1e-12 {
                2.0 * correlation / energy
            } else {
                0.0
            };
        });
}

/// The highest point of each positive lobe after the zero-lag lobe, as (lag, value).
fn key_maxima(nsdf: &[f32], min_lag: usize, found: &mut [(usize, f32); MAX_KEY_MAXIMA]) -> usize {
    let first_negative = match nsdf.iter().position(|&value| value < 0.0) {
        Some(lag) => lag,
        None => return 0,
    };
    let (count, open_lobe) = nsdf.iter().enumerate().skip(first_negative).fold(
        (0usize, None::<(usize, f32)>),
        |(count, lobe), (lag, &value)| match (value > 0.0, lobe) {
            (true, Some((best_lag, best_value))) if value <= best_value => {
                (count, Some((best_lag, best_value)))
            }
            (true, _) => (count, Some((lag, value))),
            (false, Some(best)) if count < MAX_KEY_MAXIMA && best.0 >= min_lag => {
                found[count] = best;
                (count + 1, None)
            }
            (false, _) => (count, None),
        },
    );
    match open_lobe {
        Some(best) if count < MAX_KEY_MAXIMA && best.0 >= min_lag && best.0 + 1 < nsdf.len() => {
            found[count] = best;
            count + 1
        }
        _ => count,
    }
}

fn parabolic_peak(nsdf: &[f32], lag: usize) -> (f32, f32) {
    if lag == 0 || lag + 1 >= nsdf.len() {
        return (lag as f32, nsdf[lag]);
    }
    let (left, centre, right) = (nsdf[lag - 1], nsdf[lag], nsdf[lag + 1]);
    let curvature = left - 2.0 * centre + right;
    if curvature.abs() < 1e-12 {
        return (lag as f32, centre);
    }
    let offset = 0.5 * (left - right) / curvature;
    (lag as f32 + offset, centre - 0.25 * (left - right) * offset)
}

/// Estimates the fundamental of `window`. `nsdf` is scratch space at least `max_lag + 1`
/// long, passed in so the audio thread never allocates.
pub fn estimate_pitch(
    window: &[f32],
    sample_rate: f32,
    min_lag: usize,
    max_lag: usize,
    nsdf: &mut [f32],
) -> Option<PitchEstimate> {
    if max_lag <= min_lag + 2 || max_lag >= window.len() {
        return None;
    }
    fill_nsdf(window, max_lag, nsdf);
    let mut found = [(0usize, 0.0f32); MAX_KEY_MAXIMA];
    let count = key_maxima(&nsdf[..=max_lag], min_lag, &mut found);
    let highest = found[..count]
        .iter()
        .map(|&(_, value)| value)
        .fold(0.0f32, f32::max);
    let &(lag, _) = found[..count]
        .iter()
        .find(|&&(_, value)| value >= KEY_MAXIMUM_RATIO * highest)?;
    let (refined_lag, clarity) = parabolic_peak(&nsdf[..=max_lag], lag);
    Some(PitchEstimate {
        frequency: sample_rate / refined_lag,
        clarity,
    })
}
