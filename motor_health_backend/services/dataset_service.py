import csv
import json
import os
import time
from datetime import datetime

from db import DATASET_STORAGE_DIR


class DatasetRecorder:
    def __init__(self):
        self.active = None

    def start(self, motor: dict, condition_label: str, speed_label: str, duration_sec: int, sampling_rate: float):
        timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        folder_name = f"dataset_{timestamp}_{condition_label.lower().replace(' ', '_')}"
        dataset_dir = os.path.join(DATASET_STORAGE_DIR, f"motor_{motor['id']}", folder_name)
        os.makedirs(dataset_dir, exist_ok=True)

        metadata_path = os.path.join(dataset_dir, "metadata.json")
        raw_imu_path = os.path.join(dataset_dir, "raw_imu.csv")
        raw_audio_path = os.path.join(dataset_dir, "raw_audio.csv")
        combined_path = os.path.join(dataset_dir, "combined_raw.csv")

        with open(raw_imu_path, "w", newline="", encoding="utf-8") as imu_file:
            csv.writer(imu_file).writerow(["timestamp", "seq", "ax", "ay", "az", "gx", "gy", "gz"])
        with open(raw_audio_path, "w", newline="", encoding="utf-8") as audio_file:
            csv.writer(audio_file).writerow(["timestamp", "seq", "mic"])
        with open(combined_path, "w", newline="", encoding="utf-8") as combined_file:
            csv.writer(combined_file).writerow(["timestamp", "seq", "ax", "ay", "az", "gx", "gy", "gz", "mic"])

        metadata = {
            "motor_id": motor["id"],
            "motor_name": motor["name"],
            "condition_label": condition_label,
            "speed_label": speed_label,
            "duration_sec": duration_sec,
            "sampling_rate": sampling_rate,
            "started_at": int(time.time() * 1000),
        }
        with open(metadata_path, "w", encoding="utf-8") as metadata_file:
            json.dump(metadata, metadata_file, indent=2)

        self.active = {
            "motor": motor,
            "condition_label": condition_label,
            "speed_label": speed_label,
            "duration_sec": duration_sec,
            "sampling_rate": sampling_rate,
            "dataset_dir": dataset_dir,
            "metadata_path": metadata_path,
            "raw_imu_path": raw_imu_path,
            "raw_audio_path": raw_audio_path,
            "combined_path": combined_path,
            "started_at": metadata["started_at"],
            "state": "recording",
            "packet_count": 0,
            "dropped_packet_count": 0,
        }
        return self.active

    def append(self, packet: dict):
        if not self.active or self.active["state"] != "recording":
            return

        with open(self.active["raw_imu_path"], "a", newline="", encoding="utf-8") as imu_file:
            csv.writer(imu_file).writerow([
                packet["timestamp"], packet["seq"], packet["ax"], packet["ay"], packet["az"], packet["gx"], packet["gy"], packet["gz"],
            ])
        with open(self.active["raw_audio_path"], "a", newline="", encoding="utf-8") as audio_file:
            csv.writer(audio_file).writerow([packet["timestamp"], packet["seq"], packet["mic"]])
        with open(self.active["combined_path"], "a", newline="", encoding="utf-8") as combined_file:
            csv.writer(combined_file).writerow([
                packet["timestamp"], packet["seq"], packet["ax"], packet["ay"], packet["az"], packet["gx"], packet["gy"], packet["gz"], packet["mic"],
            ])
        self.active["packet_count"] += 1

    def pause(self):
        if self.active:
            self.active["state"] = "paused"

    def resume(self):
        if self.active:
            self.active["state"] = "recording"

    def stop(self):
        active = self.active
        self.active = None
        return active


dataset_recorder = DatasetRecorder()
