class SensorSimulation {
  constructor(roomData, buildings) {
    this.roomData = roomData;
    this.buildings = buildings;
    this.hasRealSensorData = false;
    this.initCounts();
    this.startSimulation();

    document.addEventListener('sensorPulse', this.handlePulseEvent.bind(this));
  }

  initCounts() {
    this.buildings.forEach(b => {
      if (!b.peopleCount) b.peopleCount = Math.floor(Math.random() * 251) + 150;
    });
    for (const id in this.roomData) {
      if (this.roomData[id].type === 'washroom') continue;
      if (this.roomData[id].people < 1 || this.roomData[id].people > 60) {
        this.roomData[id].people = Math.floor(Math.random() * 41) + 10;
      }
    }
  }

  startSimulation() {
    setInterval(() => {
      if (!window.liveMode) this.simulateEvent();
    }, Math.random() * 3000 + 2000);

    // Poll real ESP32 data from the backend
    this.syncWithRealSensor();
    setInterval(() => {
      this.syncWithRealSensor();
    }, 3000);
  }

  getSensorEndpoint() {
    if (window.location.protocol.startsWith('http')) {
      return '/sensor-data';
    }
    return 'http://localhost:8000/sensor-data';
  }

  async syncWithRealSensor() {
    try {
      let response = await fetch(this.getSensorEndpoint());
      if (!response.ok && this.getSensorEndpoint() !== 'http://localhost:8000/sensor-data') {
        response = await fetch('http://localhost:8000/sensor-data');
      }
      if (!response.ok) throw new Error('Network response was not ok');

      const data = await response.json();
      this.hasRealSensorData = true;

      // 1. Update building b25 peopleCount with buildingCount from ESP32
      const b25 = this.buildings.find(b => b.id === 'b25');
      if (b25 && data.buildingCount !== undefined) {
        b25.peopleCount = data.buildingCount;
      }

      // 2. Map roomOccupied / room1 / room2 / room3 to actual roomData keys
      const target1 = this.roomData['F1-T1'] || this.roomData['ECE-101'];
      if (target1 && data.roomOccupied !== undefined) {
        target1.people = data.roomOccupied ? 1 : 0;
      }
      if (this.roomData['F1-T2'] && data.room2 !== undefined) {
        this.roomData['F1-T2'].people = data.room2 ? 1 : 0;
      }
      if (this.roomData['F1-T3'] && data.room3 !== undefined) {
        this.roomData['F1-T3'].people = data.room3 ? 1 : 0;
      }

      // 3. Update ALL rooms temp & humidity with real sensor values
      for (const id in this.roomData) {
        if (data.temperature !== undefined) this.roomData[id].temp = data.temperature;
        if (data.humidity !== undefined) this.roomData[id].hum = data.humidity;
      }

      // 4. Store full response globally
      window.latestSensorData = data;

      // 5. Trigger UI update
      this.updateUI();
    } catch (error) {
      this.hasRealSensorData = false;
    }
  }

  simulateEvent() {
    if (Math.random() > 0.5 && Object.keys(this.roomData).length > 0) {
      const roomIds = Object.keys(this.roomData).filter(id => {
        if (this.roomData[id].type === 'washroom') return false;
        if (this.hasRealSensorData && (id === 'F1-T1' || id === 'F1-T2' || id === 'F1-T3')) return false;
        return true;
      });
      if (roomIds.length === 0) return;

      const roomId = roomIds[Math.floor(Math.random() * roomIds.length)];
      const room = this.roomData[roomId];
      const isEntry = Math.random() > 0.5;

      if (isEntry && room.people < room.cap) room.people++;
      else if (!isEntry && room.people > 0) room.people--;

      this.triggerRedDotPulse('room-' + roomId);
      this.updateUI();
    } else if (this.buildings.length > 0) {
      const candidates = this.hasRealSensorData
        ? this.buildings.filter(b => b.id !== 'b25')
        : this.buildings;
      const b = candidates[Math.floor(Math.random() * candidates.length)];
      const isEntry = Math.random() > 0.5;

      if (isEntry) b.peopleCount++;
      else if (!isEntry && b.peopleCount > 0) b.peopleCount--;

      this.triggerRedDotPulse('bldg-' + b.id);
      this.updateUI();
    }
  }

  triggerRedDotPulse(elementId) {
    const event = new CustomEvent('sensorPulse', { detail: { id: elementId } });
    document.dispatchEvent(event);
  }

  handlePulseEvent(e) {
    const id = e.detail.id;
    const dot = document.getElementById('door-dot-' + id);
    if (dot) {
      dot.classList.remove('door-pulse');
      void dot.offsetWidth;
      dot.classList.add('door-pulse');
      setTimeout(() => dot.classList.remove('door-pulse'), 1500);
    }
  }

  updateUI() {
    if (typeof window.glassUI !== 'undefined') window.glassUI.updateLiveCount();

    const indoorEl = document.getElementById('indoor');
    if (indoorEl && indoorEl.classList.contains('active')) {
      for (const id in this.roomData) {
        const textEl = document.getElementById('rcount-' + id);
        if (textEl) {
          const p = this.roomData[id].people;
          textEl.textContent = p + 'p';
          if (typeof window.cHex === 'function') {
            textEl.setAttribute('fill', window.cHex(p));
          }
        }
      }
    }
  }
}

window.SensorSimulation = SensorSimulation;
