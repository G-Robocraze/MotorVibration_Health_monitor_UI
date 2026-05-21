import threading
import time

import serial
from serial.tools import list_ports

from services.acquisition_service import acquisition_service


CSV_HEADER = "timestamp_us,seq,ax,ay,az,gx,gy,gz,mic_raw,mic_rms,mic_peak"


class USBSerialService:
    def __init__(self):
        self._serial = None
        self._thread = None
        self._stop_event = threading.Event()
        self._port = None
        self._baud_rate = 921600

    def scan_ports(self):
        return [port.device for port in list_ports.comports()]

    def status(self):
        return {
            "port": self._port,
            "baud_rate": self._baud_rate,
            "connected": self._serial is not None and self._serial.is_open,
            "available_ports": self.scan_ports(),
            **acquisition_service.device_status,
        }

    def connect(self, port: str, baud_rate: int):
        self.disconnect()
        try:
            self._serial = serial.Serial(port, baud_rate, timeout=0.25)
            self._port = port
            self._baud_rate = baud_rate
            self._stop_event.clear()
            self._thread = threading.Thread(target=self._reader_loop, daemon=True)
            self._thread.start()
            acquisition_service.set_connection(port, baud_rate, True, None)
            acquisition_service.log(acquisition_service.active_motor_id or 1, "info", f"USB connected on {port} at {baud_rate} baud.")
            time.sleep(0.15)
            try:
                self.send_command("STATUS")
            except RuntimeError:
                pass
            return self.status()
        except Exception as exc:
            acquisition_service.set_connection(port, baud_rate, False, str(exc))
            raise

    def disconnect(self):
        self._stop_event.set()
        if self._serial is not None:
            try:
                self._serial.close()
            except Exception:
                pass
        self._serial = None
        acquisition_service.set_connection(self._port, self._baud_rate, False, None)

    def send_command(self, command: str):
        if self._serial is None or not self._serial.is_open:
            raise RuntimeError("USB serial device is not connected")
        self._serial.write(f"{command}\n".encode("utf-8"))
        self._serial.flush()
        acquisition_service.log(acquisition_service.active_motor_id or 1, "command", command)

    def _reader_loop(self):
        while not self._stop_event.is_set() and self._serial is not None:
            try:
                raw_line = self._serial.readline().decode("utf-8", errors="ignore").strip()
                if not raw_line:
                    continue
                self._handle_line(raw_line)
            except Exception as exc:
                acquisition_service.set_connection(self._port, self._baud_rate, False, str(exc))
                time.sleep(0.2)

    def _handle_line(self, line: str):
        motor_id = acquisition_service.active_motor_id or 1

        if line == CSV_HEADER or line.startswith("timestamp_us,seq,"):
            acquisition_service.log(motor_id, "header", line)
            return

        if line.startswith("STATUS,"):
            self._handle_status_line(motor_id, line)
            return

        if line.startswith("OK") or line.startswith("ERR"):
            acquisition_service.log(motor_id, "response", line)
            return

        if line.startswith("rst:") or line.startswith("ESP-ROM:") or line.startswith("ets "):
            acquisition_service.log(motor_id, "boot", line)
            return

        if line.startswith("["):
            acquisition_service.log(motor_id, "diag", line)
            return

        packet = self._parse_csv_packet(line)
        if packet is not None:
            acquisition_service.ingest_raw_packet(packet)
            return

        acquisition_service.log(motor_id, "warn", f"Unparsed USB line: {line}")

    def _handle_status_line(self, motor_id: int, line: str):
        status = {}
        parts = [item.strip() for item in line.split(",")]
        for item in parts[1:]:
            if "=" not in item:
                continue
            key, raw_value = item.split("=", 1)
            key = key.strip()
            raw_value = raw_value.strip()
            if key in {"streaming", "imu_ok", "mic_ok"}:
                status[key] = raw_value == "1"
            elif key in {"rate_hz", "seq"}:
                try:
                    status[key] = int(raw_value)
                except ValueError:
                    status[key] = None
            else:
                status[key] = raw_value

        acquisition_service.update_device_status(status)
        acquisition_service.log(motor_id, "status", line)

    def _parse_csv_packet(self, line: str):
        parts = [item.strip() for item in line.split(",")]
        if len(parts) != 11:
            return None

        try:
            timestamp_us = int(parts[0])
            seq = int(parts[1])
            ax = float(parts[2])
            ay = float(parts[3])
            az = float(parts[4])
            gx = float(parts[5])
            gy = float(parts[6])
            gz = float(parts[7])
            mic_raw = float(parts[8])
            mic_rms = float(parts[9])
            mic_peak = float(parts[10])
        except ValueError:
            return None

        return {
            "seq": seq,
            "timestamp": max(1, int(timestamp_us / 1000)),
            "ax": ax,
            "ay": ay,
            "az": az,
            "gx": gx,
            "gy": gy,
            "gz": gz,
            "mic": mic_raw,
            "mic_rms": mic_rms,
            "mic_peak": mic_peak,
        }


usb_serial_service = USBSerialService()
