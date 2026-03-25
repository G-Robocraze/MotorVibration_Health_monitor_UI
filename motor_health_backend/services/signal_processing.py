import numpy as np
import librosa
from scipy.fft import fft, fftfreq

def chunk_signal(signal: np.ndarray, chunk_size: int, overlap: float = 0.5) -> list:
    step = int(chunk_size * (1 - overlap))
    chunks = []
    for start in range(0, len(signal) - chunk_size + 1, step):
        chunks.append(signal[start:start + chunk_size])
    return chunks

def calculate_rms(signal: np.ndarray) -> float:
    return float(np.sqrt(np.mean(signal**2)))

def calculate_peak_amplitude(signal: np.ndarray) -> float:
    return float(np.max(np.abs(signal)))

def get_dominant_frequency(signal: np.ndarray, sample_rate: int) -> float:
    n = len(signal)
    yf = fft(signal)
    xf = fftfreq(n, 1 / sample_rate)
    
    # Get the positive frequencies
    positive_frequencies = xf[:n//2]
    positive_amplitudes = np.abs(yf[:n//2])
    
    idx = np.argmax(positive_amplitudes)
    return float(positive_frequencies[idx])

def generate_spectrogram(audio_data: np.ndarray, sample_rate: int):
    # Returns a DB-scaled spectrogram array
    stft = librosa.stft(audio_data)
    spectrogram = librosa.amplitude_to_db(np.abs(stft), ref=np.max)
    return spectrogram
