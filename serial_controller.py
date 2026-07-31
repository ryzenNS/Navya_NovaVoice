"""
NovaVoice USB Serial Controller
================================
Handles USB Serial communication with Arduino UNO.
Includes auto COM port detection, graceful auto-reconnect, and error-safe reads/writes.
"""

import time
import threading
from typing import Optional, List, Callable
import serial
import serial.tools.list_ports

from config import SERIAL_BAUD_RATE, DEFAULT_COM_PORT, SERIAL_READ_TIMEOUT, RECONNECT_DELAY_SECONDS, LogColors

class SerialController:
    """Controls communication over serial interface with Arduino UNO hardware."""
    
    def __init__(self, port: str = DEFAULT_COM_PORT, baudrate: int = SERIAL_BAUD_RATE):
        self.port: str = port
        self.baudrate: int = baudrate
        self.ser: Optional[serial.Serial] = None
        self.is_connected: bool = False
        self._lock = threading.Lock()

    def find_arduino_port(self) -> Optional[str]:
        """Automatically scans system serial ports to detect connected Arduino UNO."""
        ports = serial.tools.list_ports.comports()
        print(f"{LogColors.CYAN}[SERIAL] Scanning {len(ports)} available serial ports...{LogColors.RESET}")
        
        # Priority 1: Check known Arduino hardware IDs / vendor descriptions
        for p in ports:
            port_desc = f"{p.device} - {p.description} ({p.hwid})".lower()
            if "arduino" in port_desc or "ch340" in port_desc or "ft232" in port_desc or "usb serial" in port_desc:
                print(f"{LogColors.GREEN}[SERIAL] Auto-detected Arduino at: {p.device}{LogColors.RESET}")
                return p.device

        # Priority 2: Fallback to first available port if ports exist
        if ports:
            chosen = ports[0].device
            print(f"{LogColors.YELLOW}[SERIAL] Arduino description not explicitly matched. Trying port: {chosen}{LogColors.RESET}")
            return chosen

        return None

    def connect(self) -> bool:
        """Establishes connection to the Arduino serial port. Returns True if successful."""
        with self._lock:
            if self.is_connected and self.ser and self.ser.is_open:
                return True

            target_port = self.port
            if target_port == "AUTO" or not target_port:
                detected = self.find_arduino_port()
                if not detected:
                    print(f"{LogColors.RED}[SERIAL ERROR] No Arduino USB serial port detected. Running in disconnected mode.{LogColors.RESET}")
                    return False
                target_port = detected

            try:
                print(f"{LogColors.CYAN}[SERIAL] Opening serial connection on {target_port} @ {self.baudrate} baud...{LogColors.RESET}")
                self.ser = serial.Serial(
                    port=target_port,
                    baudrate=self.baudrate,
                    timeout=SERIAL_READ_TIMEOUT
                )
                time.sleep(2)  # Allow Arduino UNO bootloader reset time
                self.is_connected = True
                self.port = target_port
                print(f"{LogColors.GREEN}[SERIAL] Connected successfully to Arduino on {target_port}!{LogColors.RESET}")
                return True
            except Exception as e:
                print(f"{LogColors.RED}[SERIAL ERROR] Could not connect to {target_port}: {e}{LogColors.RESET}")
                self.is_connected = False
                self.ser = None
                return False

    def send_command(self, command: str) -> bool:
        """Sends a text command to Arduino over Serial (e.g., 'OPEN', 'CLOSE', 'LEDON', 'LEDOFF', 'START', 'STOP')."""
        with self._lock:
            if not self.is_connected or not self.ser or not self.ser.is_open:
                print(f"{LogColors.YELLOW}[SERIAL WARN] Port not connected. Attempting auto-reconnect...{LogColors.RESET}")
                if not self.reconnect():
                    print(f"{LogColors.RED}[SERIAL ERROR] Command '{command}' dropped - serial offline.{LogColors.RESET}")
                    return False

            try:
                clean_cmd = command.strip() + "\n"
                self.ser.write(clean_cmd.encode('utf-8'))
                self.ser.flush()
                print(f"{LogColors.GREEN}[SERIAL TX] -> Sent command to Arduino: {command.strip()}{LogColors.RESET}")
                return True
            except Exception as e:
                print(f"{LogColors.RED}[SERIAL ERROR] Failed sending command '{command}': {e}{LogColors.RESET}")
                self.is_connected = False
                return False

    def read_message(self) -> Optional[str]:
        """Reads a line of text sent from Arduino over Serial."""
        if not self.is_connected or not self.ser or not self.ser.is_open:
            return None

        try:
            if self.ser.in_waiting > 0:
                line = self.ser.readline().decode('utf-8', errors='ignore').strip()
                if line:
                    return line
        except Exception as e:
            print(f"{LogColors.RED}[SERIAL ERROR] Error reading serial stream: {e}{LogColors.RESET}")
            self.is_connected = False

        return None

    def reconnect(self) -> bool:
        """Attempts to reconnect to Arduino cleanly."""
        print(f"{LogColors.YELLOW}[SERIAL] Attempting reconnection in {RECONNECT_DELAY_SECONDS} seconds...{LogColors.RESET}")
        self.disconnect()
        time.sleep(RECONNECT_DELAY_SECONDS)
        return self.connect()

    def disconnect(self):
        """Safely closes serial connection."""
        with self._lock:
            if self.ser and self.ser.is_open:
                try:
                    self.ser.close()
                    print(f"{LogColors.CYAN}[SERIAL] Disconnected serial port.{LogColors.RESET}")
                except Exception as e:
                    print(f"{LogColors.RED}[SERIAL ERROR] Exception during disconnect: {e}{LogColors.RESET}")
            self.is_connected = False
            self.ser = None
