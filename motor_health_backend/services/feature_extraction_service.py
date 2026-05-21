import numpy as np
from scipy.stats import kurtosis, skew

from services.audio_calibration_service import apply_audio_calibration
from services.fft_service import compute_fft_features
from services.preprocessing_service import normalize_signal, zero_crossing_rate


def _safe_div(numerator: float, denominator: float):
    if abs(denominator) < 1e-12:
        return 0.0
    return float(numerator / denominator)


def _time_domain_features(signal, prefix: str):
    signal = np.asarray(signal, dtype=float)
    if signal.size == 0:
        return {f"{prefix}_{name}": 0.0 for name in [
            "mean", "rms", "peak", "peak_to_peak", "variance", "std", "skewness",
            "kurtosis", "crest_factor", "impulse_factor", "shape_factor",
            "clearance_factor", "zero_crossing_rate", "energy", "short_time_energy",
        ]}

    abs_signal = np.abs(signal)
    rms = float(np.sqrt(np.mean(signal**2)))
    peak = float(np.max(abs_signal))
    mean_abs = float(np.mean(abs_signal))
    sqrt_abs_mean = float(np.mean(np.sqrt(abs_signal + 1e-12))) ** 2
    variance = float(np.var(signal))
    std = float(np.std(signal))
    energy = float(np.sum(signal**2))
    return {
        f"{prefix}_mean": float(np.mean(signal)),
        f"{prefix}_rms": rms,
        f"{prefix}_peak": peak,
        f"{prefix}_peak_to_peak": float(np.ptp(signal)),
        f"{prefix}_variance": variance,
        f"{prefix}_std": std,
        f"{prefix}_skewness": float(skew(signal)) if signal.size > 2 else 0.0,
        f"{prefix}_kurtosis": float(kurtosis(signal)) if signal.size > 3 else 0.0,
        f"{prefix}_crest_factor": _safe_div(peak, rms),
        f"{prefix}_impulse_factor": _safe_div(peak, mean_abs),
        f"{prefix}_shape_factor": _safe_div(rms, mean_abs),
        f"{prefix}_clearance_factor": _safe_div(peak, sqrt_abs_mean),
        f"{prefix}_zero_crossing_rate": zero_crossing_rate(signal),
        f"{prefix}_energy": energy,
        f"{prefix}_short_time_energy": _safe_div(energy, signal.size),
    }


def extract_feature_vector(vibration_signal, audio_signal, sampling_rate: float, trend_context=None, audio_calibration_profile=None):
    trend_context = trend_context or {}
    vibration_signal = normalize_signal(vibration_signal)
    audio_signal = apply_audio_calibration(audio_signal, audio_calibration_profile)
    audio_signal = normalize_signal(audio_signal)

    vib_time = _time_domain_features(vibration_signal, "vib")
    audio_time = _time_domain_features(audio_signal, "audio")
    vib_fft = compute_fft_features(vibration_signal, sampling_rate)
    audio_fft = compute_fft_features(audio_signal, sampling_rate)

    features = {
        **vib_time,
        **audio_time,
        "vib_dominant_frequency": vib_fft["dominant_frequency"],
        "vib_spectral_centroid": vib_fft["spectral_centroid"],
        "vib_spectral_bandwidth": vib_fft["spectral_bandwidth"],
        "vib_spectral_rolloff": vib_fft["spectral_rolloff"],
        "vib_spectral_entropy": vib_fft["spectral_entropy"],
        "vib_low_band_energy": vib_fft["low_band_energy"],
        "vib_mid_band_energy": vib_fft["mid_band_energy"],
        "vib_high_band_energy": vib_fft["high_band_energy"],
        "vib_broadband_energy": vib_fft["broadband_energy"],
        "audio_dominant_frequency": audio_fft["dominant_frequency"],
        "audio_spectral_centroid": audio_fft["spectral_centroid"],
        "audio_spectral_bandwidth": audio_fft["spectral_bandwidth"],
        "audio_spectral_rolloff": audio_fft["spectral_rolloff"],
        "audio_spectral_flatness": _safe_div(np.exp(np.mean(np.log(np.abs(audio_signal) + 1e-12))), np.mean(np.abs(audio_signal) + 1e-12)),
        "audio_spectral_flux": float(np.mean(np.abs(np.diff(audio_signal)))) if audio_signal.size > 1 else 0.0,
        "audio_spectral_entropy": audio_fft["spectral_entropy"],
        "audio_low_band_energy": audio_fft["low_band_energy"],
        "audio_mid_band_energy": audio_fft["mid_band_energy"],
        "audio_high_band_energy": audio_fft["high_band_energy"],
        "vib_trend_rms": float(trend_context.get("vib_trend_rms", 0.0)),
        "vib_trend_energy": float(trend_context.get("vib_trend_energy", 0.0)),
        "audio_trend_energy": float(trend_context.get("audio_trend_energy", 0.0)),
    }

    return features, {"vibration_fft": vib_fft, "audio_fft": audio_fft}
