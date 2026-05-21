import numpy as np


def compute_fft_features(signal: np.ndarray, sampling_rate: float):
    if signal.size == 0 or sampling_rate <= 0:
        return {
            "dominant_frequency": 0.0,
            "spectral_centroid": 0.0,
            "spectral_bandwidth": 0.0,
            "spectral_rolloff": 0.0,
            "spectral_entropy": 0.0,
            "low_band_energy": 0.0,
            "mid_band_energy": 0.0,
            "high_band_energy": 0.0,
            "broadband_energy": 0.0,
            "frequencies": [],
            "magnitudes": [],
        }

    window = np.hanning(signal.size)
    windowed = signal * window
    spectrum = np.fft.rfft(windowed)
    magnitudes = np.abs(spectrum)
    frequencies = np.fft.rfftfreq(signal.size, d=1.0 / sampling_rate)

    if magnitudes.size == 0 or np.allclose(magnitudes.sum(), 0.0):
        return {
            "dominant_frequency": 0.0,
            "spectral_centroid": 0.0,
            "spectral_bandwidth": 0.0,
            "spectral_rolloff": 0.0,
            "spectral_entropy": 0.0,
            "low_band_energy": 0.0,
            "mid_band_energy": 0.0,
            "high_band_energy": 0.0,
            "broadband_energy": 0.0,
            "frequencies": frequencies.tolist(),
            "magnitudes": magnitudes.tolist(),
        }

    magnitude_sum = magnitudes.sum()
    normalized = magnitudes / magnitude_sum
    dominant_frequency = float(frequencies[int(np.argmax(magnitudes))])
    spectral_centroid = float(np.sum(frequencies * normalized))
    spectral_bandwidth = float(np.sqrt(np.sum(((frequencies - spectral_centroid) ** 2) * normalized)))
    cumulative = np.cumsum(normalized)
    rolloff_idx = int(np.searchsorted(cumulative, 0.85))
    spectral_rolloff = float(frequencies[min(rolloff_idx, len(frequencies) - 1)])
    spectral_entropy = float(-np.sum(normalized * np.log2(normalized + 1e-12)))

    def band_energy(low: float, high: float):
        mask = (frequencies >= low) & (frequencies < high)
        return float(np.sum(magnitudes[mask] ** 2))

    return {
        "dominant_frequency": dominant_frequency,
        "spectral_centroid": spectral_centroid,
        "spectral_bandwidth": spectral_bandwidth,
        "spectral_rolloff": spectral_rolloff,
        "spectral_entropy": spectral_entropy,
        "low_band_energy": band_energy(0, 200),
        "mid_band_energy": band_energy(200, 1000),
        "high_band_energy": band_energy(1000, max(sampling_rate / 2, 1001)),
        "broadband_energy": float(np.sum(magnitudes**2)),
        "frequencies": frequencies.tolist(),
        "magnitudes": magnitudes.tolist(),
    }
