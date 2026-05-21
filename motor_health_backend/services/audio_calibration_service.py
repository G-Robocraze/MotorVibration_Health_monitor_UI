import csv
import json
import os
import shutil
import time
from datetime import datetime

import numpy as np

from db import CALIBRATION_STORAGE_DIR
from models import AudioCalibrationProfile


def build_audio_profile(mic_values, mic_rms_values, mic_peak_values):
    audio = np.asarray(mic_values, dtype=float)
    rms_values = np.asarray(mic_rms_values, dtype=float)
    peak_values = np.asarray(mic_peak_values, dtype=float)

    raw_mean = float(np.mean(audio)) if audio.size else 0.0
    raw_std = float(np.std(audio)) if audio.size else 0.0
    raw_rms = float(np.sqrt(np.mean(audio ** 2))) if audio.size else 0.0
    raw_peak = float(np.max(np.abs(audio))) if audio.size else 0.0
    noise_floor = float(max(raw_std * 2.0, raw_rms * 1.1, 1.0))

    return {
        "raw_mean": raw_mean,
        "raw_std": raw_std,
        "raw_rms": raw_rms,
        "raw_peak": raw_peak,
        "mic_rms_mean": float(np.mean(rms_values)) if rms_values.size else 0.0,
        "mic_peak_mean": float(np.mean(peak_values)) if peak_values.size else 0.0,
        "noise_floor": noise_floor,
        "method": "mean_subtraction_and_noise_floor_gating",
    }


def get_latest_audio_profile(db, motor_id: int):
    return (
        db.query(AudioCalibrationProfile)
        .filter(AudioCalibrationProfile.motor_id == motor_id)
        .order_by(AudioCalibrationProfile.created_at.desc())
        .first()
    )


def apply_audio_calibration(audio_signal, calibration_profile):
    if calibration_profile is None:
        return np.asarray(audio_signal, dtype=float)

    profile = calibration_profile
    if hasattr(calibration_profile, "profile_json"):
        profile = json.loads(calibration_profile.profile_json)

    signal = np.asarray(audio_signal, dtype=float)
    if signal.size == 0:
        return signal

    centered = signal - float(profile.get("raw_mean", 0.0))
    noise_floor = float(profile.get("noise_floor", 0.0))
    if noise_floor > 0:
        centered[np.abs(centered) < noise_floor] = 0.0
    return centered


class AudioCalibrationRecorder:
    def __init__(self):
        self.active = None

    def start(self, motor: dict, duration_sec: int):
        timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        calibration_dir = os.path.join(CALIBRATION_STORAGE_DIR, f"motor_{motor['id']}", f"ambient_{timestamp}")
        os.makedirs(calibration_dir, exist_ok=True)

        csv_path = os.path.join(calibration_dir, "ambient_audio.csv")
        with open(csv_path, "w", newline="", encoding="utf-8") as audio_file:
            csv.writer(audio_file).writerow(["timestamp", "seq", "mic", "mic_rms", "mic_peak"])

        self.active = {
            "motor": motor,
            "duration_sec": duration_sec,
            "started_at": int(time.time() * 1000),
            "state": "recording",
            "calibration_dir": calibration_dir,
            "csv_path": csv_path,
            "packet_count": 0,
            "mic_values": [],
            "mic_rms_values": [],
            "mic_peak_values": [],
        }
        return self.active

    def append(self, packet: dict):
        if not self.active or self.active["state"] != "recording":
            return

        mic = float(packet.get("mic", 0.0))
        mic_rms = float(packet.get("mic_rms", 0.0))
        mic_peak = float(packet.get("mic_peak", 0.0))
        with open(self.active["csv_path"], "a", newline="", encoding="utf-8") as audio_file:
            csv.writer(audio_file).writerow([packet["timestamp"], packet["seq"], mic, mic_rms, mic_peak])

        self.active["packet_count"] += 1
        self.active["mic_values"].append(mic)
        self.active["mic_rms_values"].append(mic_rms)
        self.active["mic_peak_values"].append(mic_peak)

    def stop(self):
        active = self.active
        self.active = None
        if not active:
            return None

        profile = build_audio_profile(
            active["mic_values"],
            active["mic_rms_values"],
            active["mic_peak_values"],
        )
        profile["sample_count"] = active["packet_count"]
        profile["duration_sec"] = active["duration_sec"]
        profile_path = os.path.join(active["calibration_dir"], "profile.json")
        with open(profile_path, "w", encoding="utf-8") as profile_file:
            json.dump(profile, profile_file, indent=2)

        active["profile"] = profile
        active["profile_path"] = profile_path
        return active

    def discard(self):
        active = self.active
        self.active = None
        if active:
            shutil.rmtree(active["calibration_dir"], ignore_errors=True)
        return active


audio_calibration_recorder = AudioCalibrationRecorder()
