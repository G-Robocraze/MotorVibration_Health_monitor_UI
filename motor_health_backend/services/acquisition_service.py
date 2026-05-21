import threading
import time
from collections import defaultdict, deque

import numpy as np

from services.audio_calibration_service import audio_calibration_recorder
from services.dataset_service import dataset_recorder
from services.fft_service import compute_fft_features


class AcquisitionService:
    def __init__(self):
        self._lock = threading.Lock()
        self.active_motor_id = None
        self.console = defaultdict(lambda: deque(maxlen=200))
        self.buffers = defaultdict(lambda: {
            "timestamps": deque(maxlen=50000),
            "seq": deque(maxlen=50000),
            "vibration": deque(maxlen=50000),
            "audio": deque(maxlen=50000),
        })
        self.device_status = {
            "port": None,
            "baud_rate": 115200,
            "connection_status": "Disconnected",
            "packet_rate": 0.0,
            "dropped_packets": 0,
            "stream_mode": "Stopped",
            "streaming_enabled": False,
            "configured_rate_hz": None,
            "firmware_version": "Unknown",
            "imu_status": "Unknown",
            "microphone_status": "Unknown",
            "protocol": "USB CSV",
            "last_seq": 0,
            "last_error": None,
        }
        self.last_seq = None
        self.last_packet_at = 0

    def set_active_motor(self, motor_id: int):
        with self._lock:
            self.active_motor_id = motor_id

    def log(self, motor_id: int, level: str, message: str):
        with self._lock:
            self.console[motor_id].appendleft({
                "timestamp": int(time.time() * 1000),
                "level": level,
                "message": message,
            })

    def ingest_raw_packet(self, packet: dict):
        with self._lock:
            motor_id = self.active_motor_id or packet.get("motor_id", 1)
            packet["motor_id"] = motor_id
            buffer = self.buffers[motor_id]
            vibration = float(np.sqrt(packet["ax"] ** 2 + packet["ay"] ** 2 + packet["az"] ** 2))
            audio = float(packet["mic"])
            buffer["timestamps"].append(packet["timestamp"])
            buffer["seq"].append(packet["seq"])
            buffer["vibration"].append(vibration)
            buffer["audio"].append(audio)

            if self.last_seq is not None and packet["seq"] > self.last_seq + 1:
                dropped = packet["seq"] - self.last_seq - 1
                self.device_status["dropped_packets"] += dropped
            self.last_seq = packet["seq"]
            self.device_status["last_seq"] = packet["seq"]

            now = time.time()
            if self.last_packet_at:
                self.device_status["packet_rate"] = round(1.0 / max(now - self.last_packet_at, 1e-6), 2)
            self.last_packet_at = now
            self.device_status["connection_status"] = "Connected"
            self.device_status["stream_mode"] = "Raw Stream"
            self.device_status["streaming_enabled"] = True
            self.device_status["imu_status"] = "Streaming"
            self.device_status["microphone_status"] = "Streaming"

            mic_rms = packet.get("mic_rms")
            mic_peak = packet.get("mic_peak")
            audio_label = f"mic_raw={audio:.2f}"
            if mic_rms is not None:
                audio_label += f" mic_rms={mic_rms:.4f}"
            if mic_peak is not None:
                audio_label += f" mic_peak={mic_peak:.4f}"
            self.console[motor_id].appendleft({
                "timestamp": packet["timestamp"],
                "level": "data",
                "message": f"RAW seq={packet['seq']} vib={vibration:.4f} {audio_label}",
            })

        dataset_recorder.append(packet)
        audio_calibration_recorder.append(packet)

    def update_device_status(self, status: dict):
        with self._lock:
            if "firmware_version" in status:
                self.device_status["firmware_version"] = status["firmware_version"]
            if "rate_hz" in status and status["rate_hz"] is not None:
                self.device_status["configured_rate_hz"] = status["rate_hz"]
            if "seq" in status and status["seq"] is not None:
                self.device_status["last_seq"] = status["seq"]
            if "streaming" in status:
                is_streaming = bool(status["streaming"])
                self.device_status["streaming_enabled"] = is_streaming
                self.device_status["stream_mode"] = "Raw Stream" if is_streaming else "Stopped"
            self.device_status["imu_status"] = "Ready" if status.get("imu_ok", False) else "Offline"
            self.device_status["microphone_status"] = "Ready" if status.get("mic_ok", False) else "Offline"

    def set_connection(self, port: str | None, baud_rate: int, connected: bool, error: str | None = None):
        with self._lock:
            self.device_status["port"] = port
            self.device_status["baud_rate"] = baud_rate
            self.device_status["connection_status"] = "Connected" if connected else "Disconnected"
            self.device_status["last_error"] = error
            if not connected:
                self.device_status["streaming_enabled"] = False
                self.device_status["stream_mode"] = "Stopped"

    def live_snapshot(self, motor_id: int):
        with self._lock:
            buffer = self.buffers[motor_id]
            timestamps = list(buffer["timestamps"])
            vibration = list(buffer["vibration"])
            audio = list(buffer["audio"])
            console = list(self.console[motor_id])
            status = dict(self.device_status)

        if timestamps:
            latest = timestamps[-1]
            indices = [idx for idx, ts in enumerate(timestamps) if latest - ts <= 10_000]
        else:
            indices = []

        time_points = [{"timestamp": timestamps[idx], "value": vibration[idx]} for idx in indices[:: max(1, len(indices) // 400 or 1)]]
        audio_points = [{"timestamp": timestamps[idx], "value": audio[idx]} for idx in indices[:: max(1, len(indices) // 400 or 1)]]
        vib_fft = compute_fft_features(np.asarray(vibration[-2048:], dtype=float), 1000)
        audio_fft = compute_fft_features(np.asarray(audio[-2048:], dtype=float), 1000)
        return {
            "device_status": status,
            "console": console,
            "vibration_points": time_points,
            "audio_points": audio_points,
            "vibration_fft": {"frequencies": vib_fft["frequencies"][::4], "magnitudes": vib_fft["magnitudes"][::4]},
            "audio_fft": {"frequencies": audio_fft["frequencies"][::4], "magnitudes": audio_fft["magnitudes"][::4]},
            "buffer_size": len(timestamps),
        }

    def latest_window(self, motor_id: int, sample_limit: int):
        with self._lock:
            buffer = self.buffers[motor_id]
            vibration = list(buffer["vibration"])[-sample_limit:]
            audio = list(buffer["audio"])[-sample_limit:]
            timestamps = list(buffer["timestamps"])[-sample_limit:]
        return timestamps, vibration, audio


acquisition_service = AcquisitionService()
