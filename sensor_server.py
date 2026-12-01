"""
LPU Smart Campus — Sensor & Static File Server (Port 8000)

Uses FastAPI + Uvicorn when installed, and automatically falls back to
Python's built-in ThreadingHTTPServer if FastAPI/Uvicorn are unavailable.
"""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import threading

LATEST_DATA = {
    "buildingCount": 42,
    "roomOccupied": True,
    "temperature": 28.4,
    "humidity": 61.5,
    "room1": True,
    "room2": False,
    "room3": True,
}
DATA_LOCK = threading.Lock()


def build_status_payload(data: dict) -> dict:
    """Build the /status room-level payload expected by all campus dashboards."""
    occ1 = bool(data.get("roomOccupied", False) or data.get("room1", False))
    occ2 = bool(data.get("room2", False))
    occ3 = bool(data.get("room3", False))
    temp = float(data.get("temperature", 28.4))
    hum = float(data.get("humidity", 61.5))
    b_count = int(data.get("buildingCount", 0))

    return {
        "buildingCount": b_count,
        "rooms": {
            "ECE-101": {"people": 1 if occ1 else 0, "temp": temp, "hum": hum},
            "F1-T1": {"people": 15 if occ1 else 5, "temp": temp, "hum": hum},
            "F1-T2": {"people": 14 if occ2 else 4, "temp": temp, "hum": hum},
            "F1-T3": {"people": 20 if occ3 else 6, "temp": temp, "hum": hum},
            "classroom-101": {"people": 15 if occ1 else 5, "temp": temp, "hum": hum},
            "classroom-102": {"people": 12 if occ2 else 4, "temp": temp, "hum": hum},
            "computer-lab": {"people": b_count, "temp": temp, "hum": hum},
        },
    }


def log_sensor_data(data: dict) -> None:
    print("--- Received New Sensor Data ---")
    print(f"Building Count: {data.get('buildingCount')}")
    print(f"Room Occupied:  {data.get('roomOccupied')}")
    print(f"Temperature:    {data.get('temperature')} C")
    print(f"Humidity:       {data.get('humidity')} %")
    print("--------------------------------")


def run_fastapi():
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware
    from fastapi.staticfiles import StaticFiles
    from pydantic import BaseModel
    import uvicorn

    class SensorData(BaseModel):
        buildingCount: int = 0
        roomOccupied: bool = False
        temperature: float = 0.0
        humidity: float = 0.0
        room1: bool = False
        room2: bool = False
        room3: bool = False

    app = FastAPI(title="LPU Smart Campus Server")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.post("/sensor-data")
    async def update_sensor_data(data: SensorData):
        payload = data.model_dump() if hasattr(data, "model_dump") else data.dict()
        with DATA_LOCK:
            LATEST_DATA.update(payload)
        log_sensor_data(payload)
        return {"status": "success", "data": payload}

    @app.get("/sensor-data")
    async def get_sensor_data():
        with DATA_LOCK:
            return dict(LATEST_DATA)

    @app.get("/status")
    async def get_status():
        with DATA_LOCK:
            return build_status_payload(LATEST_DATA)

    app.mount("/", StaticFiles(directory=".", html=True), name="static")
    uvicorn.run(app, host="0.0.0.0", port=8000)


class FallbackHandler(SimpleHTTPRequestHandler):
    """Built-in HTTP handler when FastAPI/Uvicorn are not installed."""

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        super().end_headers()

    def do_OPTIONS(self):
        self.send_response(204)
        self.end_headers()

    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/sensor-data":
            with DATA_LOCK:
                self._send_json(200, dict(LATEST_DATA))
            return
        if path == "/status":
            with DATA_LOCK:
                self._send_json(200, build_status_payload(LATEST_DATA))
            return
        if path == "/":
            self.path = "/index.html"
        super().do_GET()

    def do_POST(self):
        path = self.path.split("?")[0]
        if path != "/sensor-data":
            self._send_json(404, {"error": "Not found"})
            return
        length = int(self.headers.get("Content-Length", 0))
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            incoming = json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError:
            self._send_json(400, {"error": "Invalid JSON"})
            return

        with DATA_LOCK:
            for key in LATEST_DATA:
                if key in incoming:
                    LATEST_DATA[key] = incoming[key]
            snapshot = dict(LATEST_DATA)
        log_sensor_data(snapshot)
        self._send_json(200, {"status": "success", "data": snapshot})


def run_fallback():
    server = ThreadingHTTPServer(("0.0.0.0", 8000), FallbackHandler)
    print("Serving LPU Smart Campus on http://0.0.0.0:8000 (built-in HTTP fallback)")
    server.serve_forever()


if __name__ == "__main__":
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    try:
        import fastapi  # noqa: F401
        import uvicorn  # noqa: F401
        run_fastapi()
    except ImportError:
        run_fallback()
