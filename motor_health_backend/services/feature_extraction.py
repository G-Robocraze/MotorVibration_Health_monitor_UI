import numpy as np
import librosa
from services.signal_processing import calculate_rms, calculate_peak_amplitude, get_dominant_frequency

def extract_vibration_features(signal: np.ndarray, sample_rate: int) -> dict:
    # basic time and frequency domain features
    return {
        "rms": calculate_rms(signal),
        "peak_amplitude": calculate_peak_amplitude(signal),
        "dominant_frequency": get_dominant_frequency(signal, sample_rate)
    }

def extract_audio_features(audio_data: np.ndarray, sample_rate: int) -> dict:
    # use librosa to extract MFCCs (13 coefficients is standard)
    mfccs = librosa.feature.mfcc(y=audio_data, sr=sample_rate, n_mfcc=13)
    mfcc_mean = np.mean(mfccs.T, axis=0) # average over time
    
    features = {f"mfcc_{i+1}": float(val) for i, val in enumerate(mfcc_mean)}
    
    # Also extract some basic stats
    features["rms"] = calculate_rms(audio_data)
    features["peak_amplitude"] = calculate_peak_amplitude(audio_data)
    
    return features
