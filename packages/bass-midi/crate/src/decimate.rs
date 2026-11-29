use std::f32::consts::TAU;

/// Second-order Butterworth lowpass, transposed direct form II.
struct Biquad {
    feedforward: [f32; 3],
    feedback: [f32; 2],
    state: [f32; 2],
}

impl Biquad {
    fn lowpass(sample_rate: f32, cutoff_hz: f32) -> Self {
        let angular_frequency = TAU * cutoff_hz / sample_rate;
        let alpha = angular_frequency.sin() / (2.0 * std::f32::consts::FRAC_1_SQRT_2);
        let cosine = angular_frequency.cos();
        let normaliser = 1.0 + alpha;
        let edge = (1.0 - cosine) / 2.0 / normaliser;
        Self {
            feedforward: [edge, 2.0 * edge, edge],
            feedback: [-2.0 * cosine / normaliser, (1.0 - alpha) / normaliser],
            state: [0.0, 0.0],
        }
    }

    fn run(&mut self, input: f32) -> f32 {
        let output = self.feedforward[0] * input + self.state[0];
        self.state[0] = self.feedforward[1] * input - self.feedback[0] * output + self.state[1];
        self.state[1] = self.feedforward[2] * input - self.feedback[1] * output;
        output
    }
}

/// Lowpasses and keeps every `factor`-th sample, bringing the input down to about
/// `target_rate`. Bass fundamentals stay under 400 Hz, so a lower rate loses nothing the
/// pitch tracker needs and makes its correlation far cheaper.
pub struct Decimator {
    filters: [Biquad; 2],
    factor: u32,
    phase: u32,
    pub output_rate: f32,
}

impl Decimator {
    pub fn new(input_rate: f32, target_rate: f32) -> Self {
        let factor = ((input_rate / target_rate).round() as u32).max(1);
        let output_rate = input_rate / factor as f32;
        let cutoff_hz = output_rate * 0.4;
        Self {
            filters: [
                Biquad::lowpass(input_rate, cutoff_hz),
                Biquad::lowpass(input_rate, cutoff_hz),
            ],
            factor,
            phase: 0,
            output_rate,
        }
    }

    pub fn factor(&self) -> u32 {
        self.factor
    }

    pub fn push(&mut self, input: f32) -> Option<f32> {
        let filtered = self
            .filters
            .iter_mut()
            .fold(input, |signal, filter| filter.run(signal));
        self.phase = (self.phase + 1) % self.factor;
        (self.phase == 0).then_some(filtered)
    }
}
