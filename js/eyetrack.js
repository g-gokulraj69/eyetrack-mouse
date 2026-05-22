// =============================================
//  EyeTrack Mouse — Core JS
//  Uses MediaPipe Face Mesh for eye tracking
//  Dwell-to-click (stare 2 sec = click)
// =============================================

// ---- CONFIG ----
const CONFIG = {
  dwellTime: 2000,       // ms to stare before click
  smoothing: 5,          // 1=raw, 10=very smooth
  enableClick: true,
  enableRealMouse: true,
  dwellRadius: 60,       // px radius to count as "same spot"
};

// ---- STATE ----
let gazeX = 0, gazeY = 0;
let smoothGazeX = 0, smoothGazeY = 0;
let dwellStart = null;
let dwellTarget = null;
let clickCount = 0;
let frameCount = 0;
let lastFpsTime = Date.now();
let isTracking = false;

// ---- DOM ----
const video = document.getElementById('webcam');
const canvas = document.getElementById('face-canvas');
const ctx = canvas.getContext('2d');
const dwellCursor = document.getElementById('dwell-cursor');
const dwellRing = dwellCursor.querySelector('.dwell-ring');
const dwellTimerEl = document.getElementById('dwell-timer');
const statusDot = document.getElementById('status-dot');
const statusText = document.getElementById('status-text');
const loadFill = document.getElementById('load-fill');
const loadScreen = document.getElementById('loading-screen');
const appEl = document.getElementById('app');

// ---- LOADING ----
let loadPct = 0;
const loadInterval = setInterval(() => {
  loadPct += Math.random() * 15;
  if (loadPct > 90) loadPct = 90;
  loadFill.style.width = loadPct + '%';
}, 300);

function finishLoading() {
  clearInterval(loadInterval);
  loadFill.style.width = '100%';
  setTimeout(() => {
    loadScreen.style.opacity = '0';
    setTimeout(() => {
      loadScreen.style.display = 'none';
      appEl.classList.remove('hidden');
    }, 500);
  }, 400);
}

// ---- MEDIAPIPE FACE MESH ----
// Eye landmark indices (MediaPipe 468-point model)
const LEFT_EYE_INNER  = 133;
const LEFT_EYE_OUTER  = 33;
const RIGHT_EYE_INNER = 362;
const RIGHT_EYE_OUTER = 263;
const LEFT_IRIS       = 468;  // requires iris model
const RIGHT_IRIS      = 473;

// Fallback: use eye center from landmarks
function getEyeCenter(landmarks, inner, outer) {
  const a = landmarks[inner];
  const b = landmarks[outer];
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

let faceMesh;

async function initFaceMesh() {
  faceMesh = new FaceMesh({
    locateFile: (file) =>
      `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
  });

  faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,   // enables iris tracking
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });

  faceMesh.onResults(onFaceResults);

  const camera = new Camera(video, {
    onFrame: async () => {
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      await faceMesh.send({ image: video });
      frameCount++;
    },
    width: 640,
    height: 480,
  });

  await camera.start();
  finishLoading();
  setStatus('active', 'Tracking active');
  isTracking = true;
}

// ---- PROCESS FACE RESULTS ----
function onFaceResults(results) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
    setStatus('', 'No face detected');
    dwellCursor.style.display = 'none';
    return;
  }

  const landmarks = results.multiFaceLandmarks[0];

  // Draw eye landmarks
  drawEyeMarkers(landmarks);

  // Get iris positions (landmarks 468-477 when refineLandmarks=true)
  let rawGazeX, rawGazeY;

  if (landmarks[LEFT_IRIS] && landmarks[RIGHT_IRIS]) {
    // Use iris center for better accuracy
    const leftIris  = landmarks[LEFT_IRIS];
    const rightIris = landmarks[RIGHT_IRIS];
    rawGazeX = ((leftIris.x + rightIris.x) / 2);
    rawGazeY = ((leftIris.y + rightIris.y) / 2);
  } else {
    // Fallback to eye corners
    const leftCenter  = getEyeCenter(landmarks, LEFT_EYE_INNER,  LEFT_EYE_OUTER);
    const rightCenter = getEyeCenter(landmarks, RIGHT_EYE_INNER, RIGHT_EYE_OUTER);
    rawGazeX = (leftCenter.x + rightCenter.x) / 2;
    rawGazeY = (leftCenter.y + rightCenter.y) / 2;
  }

  // Map to screen coordinates
  // Note: video is mirrored, so we flip X
  const screenX = (1 - rawGazeX) * window.innerWidth;
  const screenY = rawGazeY * window.innerHeight;

  // Smooth the gaze
  const alpha = 1 / CONFIG.smoothing;
  smoothGazeX = smoothGazeX * (1 - alpha) + screenX * alpha;
  smoothGazeY = smoothGazeY * (1 - alpha) + screenY * alpha;

  gazeX = smoothGazeX;
  gazeY = smoothGazeY;

  // Update dwell cursor position
  updateDwellCursor();

  // Move real mouse (via postMessage to pyautogui bridge if available)
  if (CONFIG.enableRealMouse) {
    moveMouse(gazeX, gazeY);
  }

  // Update stats
  document.getElementById('stat-gaze-x').textContent = Math.round(gazeX);
  document.getElementById('stat-gaze-y').textContent = Math.round(gazeY);

  setStatus('active', 'Tracking active');
}

// ---- DRAW EYE MARKERS ON CANVAS ----
function drawEyeMarkers(landmarks) {
  // Draw dots on eye corners
  const eyePoints = [
    LEFT_EYE_INNER, LEFT_EYE_OUTER,
    RIGHT_EYE_INNER, RIGHT_EYE_OUTER,
  ];

  eyePoints.forEach(idx => {
    const pt = landmarks[idx];
    const x = pt.x * canvas.width;
    const y = pt.y * canvas.height;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#00d4ff';
    ctx.fill();
  });

  // Draw iris if available
  [LEFT_IRIS, RIGHT_IRIS].forEach(idx => {
    if (!landmarks[idx]) return;
    const pt = landmarks[idx];
    const x = pt.x * canvas.width;
    const y = pt.y * canvas.height;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.strokeStyle = '#00ff88';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

// ---- DWELL CURSOR & CLICK ----
function updateDwellCursor() {
  dwellCursor.style.display = 'block';
  dwellCursor.style.left = gazeX + 'px';
  dwellCursor.style.top  = gazeY + 'px';

  if (!CONFIG.enableClick) {
    dwellRing.style.strokeDashoffset = 157;
    return;
  }

  // Check if gaze has stayed in same area
  const dist = dwellTarget
    ? Math.hypot(gazeX - dwellTarget.x, gazeY - dwellTarget.y)
    : Infinity;

  if (dist > CONFIG.dwellRadius) {
    // Moved — reset dwell
    dwellStart = Date.now();
    dwellTarget = { x: gazeX, y: gazeY };
    dwellRing.style.strokeDashoffset = 157;
    dwellTimerEl.textContent = (CONFIG.dwellTime / 1000).toFixed(1) + 's';
    return;
  }

  const elapsed = Date.now() - dwellStart;
  const progress = Math.min(elapsed / CONFIG.dwellTime, 1);
  const dashOffset = 157 * (1 - progress);
  dwellRing.style.strokeDashoffset = dashOffset;

  const remaining = Math.max(0, (CONFIG.dwellTime - elapsed) / 1000);
  dwellTimerEl.textContent = remaining.toFixed(1) + 's';

  if (progress >= 1) {
    triggerDwellClick(gazeX, gazeY);
    dwellStart = Date.now();
    dwellTarget = { x: gazeX, y: gazeY };
  }
}

function triggerDwellClick(x, y) {
  clickCount++;
  document.getElementById('stat-clicks').textContent = clickCount;

  // Find element at gaze position
  const el = document.elementFromPoint(x, y);
  if (el) {
    el.click();
    // Visual flash
    el.style.outline = '3px solid #00d4ff';
    setTimeout(() => { el.style.outline = ''; }, 300);
  }
}

// ---- REAL MOUSE MOVE ----
// Browser cannot move the OS mouse directly (security restriction)
// For real mouse control use the Python app (see python/eyetrack_mouse.py)
function moveMouse(x, y) {
  // This sends gaze coords to a local Python bridge if running
  // Otherwise it just shows the dwell cursor
  if (window._pythonBridge) {
    window._pythonBridge.postMessage(JSON.stringify({ x, y }));
  }
}

// ---- DEMO ZONE BUTTONS ----
document.querySelectorAll('.demo-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const action = btn.dataset.action;
    const output = document.getElementById('demo-output');

    // Remove clicked class from all
    document.querySelectorAll('.demo-btn').forEach(b => b.classList.remove('clicked'));
    btn.classList.add('clicked');
    setTimeout(() => btn.classList.remove('clicked'), 600);

    switch(action) {
      case 'red':
        document.body.style.background = '#1a0010';
        output.textContent = '🔴 You gazed at RED! Background changed.';
        output.style.color = '#ff3366';
        break;
      case 'green':
        document.body.style.background = '#001a0a';
        output.textContent = '🟢 You gazed at GREEN! Background changed.';
        output.style.color = '#00ff88';
        break;
      case 'blue':
        document.body.style.background = '#001020';
        output.textContent = '🔵 You gazed at BLUE! Background changed.';
        output.style.color = '#00d4ff';
        break;
      case 'alert':
        output.textContent = '🔔 ALERT triggered by your gaze!';
        output.style.color = '#fbbf24';
        break;
      case 'reset':
        document.body.style.background = '';
        output.textContent = '🔄 Reset! Looking good.';
        output.style.color = '#00ff88';
        break;
    }
  });
});

// ---- FPS COUNTER ----
setInterval(() => {
  const now = Date.now();
  const fps = Math.round((frameCount * 1000) / (now - lastFpsTime));
  document.getElementById('stat-fps').textContent = fps;
  frameCount = 0;
  lastFpsTime = now;
}, 1000);

// ---- SETTINGS ----
document.getElementById('settings-btn').addEventListener('click', () => {
  document.getElementById('settings-panel').classList.toggle('hidden');
});
document.getElementById('close-settings').addEventListener('click', () => {
  document.getElementById('settings-panel').classList.add('hidden');
});
document.getElementById('dwell-time').addEventListener('input', function() {
  CONFIG.dwellTime = parseFloat(this.value) * 1000;
  document.getElementById('dwell-time-val').textContent = this.value + 's';
  document.querySelectorAll('.demo-btn').forEach(b => {
    b.style.setProperty('--dwell-duration', this.value + 's');
  });
});
document.getElementById('smoothing').addEventListener('input', function() {
  CONFIG.smoothing = parseInt(this.value);
  document.getElementById('smoothing-val').textContent = this.value;
});
document.getElementById('enable-click').addEventListener('change', function() {
  CONFIG.enableClick = this.checked;
});
document.getElementById('enable-real-mouse').addEventListener('change', function() {
  CONFIG.enableRealMouse = this.checked;
});

// ---- STATUS ----
function setStatus(type, msg) {
  statusDot.className = 'status-dot' + (type ? ' ' + type : '');
  statusText.textContent = msg;
}

// ---- INIT ----
setStatus('', 'Loading face model...');
initFaceMesh().catch(err => {
  console.error(err);
  setStatus('error', 'Camera error: ' + err.message);
  finishLoading();
});
