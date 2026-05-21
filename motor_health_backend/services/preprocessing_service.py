import numpy as np


def normalize_signal(signal):
    signal = np.asarray(signal, dtype=float)
    if signal.size == 0:
        return signal
    signal = signal - float(np.mean(signal))
    max_abs = float(np.max(np.abs(signal)))
    if max_abs > 0:
        signal = signal / max_abs
    return signal


def zero_crossing_rate(signal):
    if len(signal) < 2:
        return 0.0
    return float(np.mean(np.abs(np.diff(np.signbit(signal).astype(int)))))
