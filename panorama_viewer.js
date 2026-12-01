class PanoramaViewer {
  constructor() {
    this.viewer = null;
    this.container = document.getElementById('pano');
    this.panoC = document.getElementById('pano-c');
  }

  getPhotoUrl(buildingId, floor, roomId) {
    if (buildingId === 'b22') return '360photos/Robopark_360.jpg';
    if (buildingId === 'b39' || buildingId === 'b45') return '360photos/Appartment_gate_360.jpg';
    if (buildingId === 'b25') return '360photos/25_360.jpg';
    if (buildingId === 'b26') return '360photos/26_front_360.jpg';
    if (buildingId === 'b27' || buildingId === 'b86') return '360photos/27_360.jpg';

    if (buildingId === 'b33' || buildingId === 'b90') {
      if (floor === 'F1') return '360photos/classroom_1_360.jpg';
      if (floor === 'F2') return '360photos/classroom_2_360.jpg';
      if (floor === 'F3') return '360photos/classroom_3_360.jpg';
      if (floor === 'F4' || floor === 'F5' || floor === 'F6') return '360photos/classroom_4_360.jpg';
      return '360photos/classroom_2_360.jpg';
    }

    if (buildingId === 'b34' || buildingId === 'b91') {
      if (floor === 'G') return '360photos/classroom_3_360.jpg';
      if (floor === 'F1') return '360photos/classroom_1_360.jpg';
      return '360photos/classroom_2_360.jpg';
    }

    if (buildingId === 'b35') {
      if (floor === 'F4' || floor === 'F5' || floor === 'F6') return '360photos/classroom_4_360.jpg';
      return '360photos/classroom_1_360.jpg';
    }

    if (['b1', 'b2', 'b5', 'b6'].includes(buildingId)) return '360photos/classroom_1_360.jpg';
    if (['b87', 'b88', 'b95'].includes(buildingId)) return '360photos/classroom_4_360.jpg';

    const fallbacks = [
      '360photos/classroom_1_360.jpg',
      '360photos/classroom_2_360.jpg',
      '360photos/classroom_3_360.jpg',
      '360photos/classroom_4_360.jpg'
    ];
    let hash = 0;
    const str = roomId || buildingId || 'default';
    for (let i = 0; i < str.length; i++) hash += str.charCodeAt(i);
    return fallbacks[hash % fallbacks.length];
  }

  openPano(buildingId, floor, roomId, title, explicitUrl) {
    const url = explicitUrl || this.getPhotoUrl(buildingId, floor, roomId);

    if (!this.container) this.container = document.getElementById('pano');
    if (!this.panoC) this.panoC = document.getElementById('pano-c');
    if (!this.container || !this.panoC) {
      console.error('Panorama container not found in DOM');
      return;
    }

    this.container.style.display = 'flex';
    document.body.classList.add('split-mode');

    const pill = document.getElementById('pano-pill');
    if (pill) pill.textContent = title || '360° View';

    if (this.viewer) {
      try { this.viewer.destroy(); } catch (e) {}
      this.viewer = null;
    }
    this.panoC.innerHTML = '';

    if (window.pannellum) {
      try {
        this.viewer = pannellum.viewer('pano-c', {
          type: 'equirectangular',
          panorama: url,
          autoLoad: true,
          compass: true,
          showZoomCtrl: false,
          mouseZoom: true,
          pitch: 0,
          yaw: 0,
          hfov: 100,
          onError: (err) => {
            console.warn('Pano load failed:', err);
            if (this.viewer) {
              try { this.viewer.destroy(); } catch (e) {}
              this.viewer = null;
            }
            this.panoC.innerHTML = `
              <div style="color:white;padding:40px;text-align:center;font-family:sans-serif;">
                <h3 style="margin-bottom:10px;font-size:20px;">⚠️ 360° Image Unavailable</h3>
                <p style="color:#aaa;font-size:14px;line-height:1.5;">
                  The panoramic image (<code>${url}</code>) could not be loaded.<br>
                  Run <code>python sensor_server.py</code> and open <code>http://localhost:8000</code>.
                </p>
              </div>`;
          }
        });
      } catch (e) {
        this.panoC.innerHTML = '<div style="color:white;padding:40px;text-align:center">⚠️ Could not load 360° view.<br>Check that image files exist in 360photos/ folder.</div>';
      }
    } else {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.css';
      document.head.appendChild(link);

      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.js';
      script.onload = () => {
        setTimeout(() => this.openPano(buildingId, floor, roomId, title, explicitUrl), 300);
      };
      document.head.appendChild(script);
      this.panoC.innerHTML = '<div style="color:white;padding:40px;text-align:center">Loading 360° viewer...</div>';
    }
  }

  close() {
    if (this.container) this.container.style.display = 'none';
    document.body.classList.remove('split-mode');
    if (this.viewer) {
      try { this.viewer.destroy(); } catch (e) {}
      this.viewer = null;
    }
    if (this.panoC) this.panoC.innerHTML = '';
  }
}

window.PanoramaViewer = PanoramaViewer;
