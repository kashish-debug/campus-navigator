import json
import sys
import time
import requests
import serial
import serial.tools.list_ports

# Configuration
COM_PORT = sys.argv[1] if len(sys.argv) > 1 else 'COM9'
BAUD_RATE = 115200
SERVER_URL = 'http://localhost:8000/sensor-data'


def get_available_ports():
    return [p.device for p in serial.tools.list_ports.comports()]


def start_reader():
    print("Starting Serial Reader...")
    print(f"Target Port: {COM_PORT} | Baud: {BAUD_RATE}")
    avail = get_available_ports()
    print(f"Available System Ports: {avail if avail else 'None detected'}")
    print("To use a specific port, run: python serial_reader.py <PORT_NAME>")

    while True:
        ser = None
        try:
            ser = serial.Serial(COM_PORT, BAUD_RATE, timeout=1)
            print(f"Connected to {COM_PORT} successfully.")

            while True:
                try:
                    if ser.in_waiting > 0:
                        line = ser.readline().decode('utf-8', errors='ignore').strip()

                        if line.startswith('{'):
                            try:
                                sensor_data = json.loads(line)
                                print(f"ESP32 Data: {sensor_data}")

                                try:
                                    response = requests.post(SERVER_URL, json=sensor_data, timeout=2)
                                    print(f"Server Response: {response.status_code}")
                                except requests.exceptions.RequestException:
                                    print("WARNING: Server unreachable. Check if sensor_server.py is running.")
                            except json.JSONDecodeError:
                                print(f"Error: Could not parse JSON: {line}")
                        elif line:
                            print(f"ESP32 Debug: {line}")

                except Exception as e:
                    print(f"Error reading from serial: {e}")
                    break

        except serial.SerialException as e:
            print(f"COM Port Error: Could not open {COM_PORT}. Retrying in 3 seconds... ({e})")
            time.sleep(3)
        except Exception as e:
            print(f"Unexpected error: {e}. Retrying in 3 seconds...")
            time.sleep(3)
        finally:
            if ser and ser.is_open:
                ser.close()


if __name__ == "__main__":
    start_reader()
