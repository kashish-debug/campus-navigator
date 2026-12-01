# LPU Smart Campus Navigator

Interactive campus navigation, indoor floor plans, 3D campus view, 360° virtual tours, and real-time ESP32 IoT sensor dashboard for Lovely Professional University (LPU).

## Features
- **Trail to 34 (CP4 Prototype)**: Interactive 7-step Gate-to-Block wayfinding prototype (`trail-to-34.html`) with Visitor/Parent & Exam-Day modes, printable physical sign mockups, standard guard script, and research matrix.
- **Campus Map**: Interactive Leaflet map with building markers, OSRM routing (Walk / Cycle / Drive), and live hardware sensor pins.
- **3D Campus View**: Interactive Three.js 3D campus visualization with hover tooltips and building selection.
- **Indoor Floor Plans**: Multi-floor SVG floor plans with animated navigation paths and room occupancy.
- **360° Virtual Tours**: Equirectangular 360° panoramas using Pannellum and Three.js.
- **IoT Backend & Serial Bridge**: FastAPI (with built-in HTTP fallback) server on port `8000` and ESP32 USB serial reader.

## Quick Start
```powershell
python sensor_server.py
```
Then open `http://localhost:8000` in your browser.

### Optional: ESP32 Serial Bridge
```powershell
pip install -r requirements.txt
python serial_reader.py COM9
```
