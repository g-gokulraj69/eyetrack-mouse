# 👁️ EyeTrack Mouse — Control Your Screen With Your Eyes

![EyeTrack](https://img.shields.io/badge/EyeTrack-Mouse-blue?style=for-the-badge&logo=eye)
![HTML](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![MediaPipe](https://img.shields.io/badge/MediaPipe-0097A7?style=for-the-badge&logo=google&logoColor=white)

> Control your mouse cursor using only your eyes — no hardware needed, just a webcam.
> Built with **MediaPipe Face Mesh** for real-time iris tracking.

---

## ✨ Features

- 👁️ **Iris Tracking** — Uses MediaPipe's 468-point face mesh with iris detection
- 🎯 **Dwell-to-Click** — Stare at any spot for 2 seconds to click (no blink needed)
- 🖱️ **Real Mouse Control** — Python app moves your actual OS mouse cursor
- 🌐 **Web App** — Browser version works without installing anything
- ⚙️ **Adjustable Settings** — Dwell time, smoothing, click toggle
- 📊 **Live Stats** — FPS, click count, gaze coordinates
- 🎨 **Demo Zone** — Try it immediately with interactive buttons

---

## 🗂️ Project Structure

```
eyetrack-mouse/
├── index.html              # Web app (browser version)
├── css/
│   └── style.css           # Futuristic dark UI
├── js/
│   └── eyetrack.js         # Web tracking logic (MediaPipe JS)
├── python/
│   ├── eyetrack_mouse.py   # Python app (real mouse control)
│   └── requirements.txt    # Python dependencies
└── README.md
```

---

## 🚀 How to Run

### Option 1 — Web App (Easiest, No Install)

1. Open `index.html` in **Chrome** or **Edge**
2. Allow camera permission when asked
3. Look at the demo buttons — stare for **2 seconds** to click!

> ⚠️ Use **VS Code Live Server** or `python -m http.server 5500` for best results.
> Direct file open may block camera on some browsers.

### Option 2 — Python App (Real Mouse Control)

**Step 1 — Install Python** (if not installed)
Download from https://python.org

**Step 2 — Install dependencies**
```bash
cd python
pip install -r requirements.txt
```

**Step 3 — Run**
```bash
python eyetrack_mouse.py
```

**Controls:**
| Key | Action |
|-----|--------|
| `Q` | Quit |
| `C` | Toggle click on/off |
| `+` | Increase dwell time |
| `-` | Decrease dwell time |
| Move mouse to top-left corner | Emergency stop |

---

## ⚙️ How It Works

```
Webcam → MediaPipe Face Mesh → Iris Landmarks → Screen Coordinates
                                                        ↓
                                              Smoothing Filter
                                                        ↓
                                              Mouse Cursor Moves
                                                        ↓
                                    Dwell Timer (stare 2 sec) → Click!
```

1. **MediaPipe** detects 468 face landmarks including iris position
2. **Iris coordinates** are mapped to screen/window coordinates
3. **Exponential smoothing** removes jittery movements
4. **Dwell detection** checks if gaze stays in same area for 2 seconds
5. **Click triggered** — no blinking needed, very accurate!

---

## 🔧 Configuration

Edit the `CONFIG` object in `js/eyetrack.js` (web) or top of `python/eyetrack_mouse.py`:

| Setting | Default | Description |
|---------|---------|-------------|
| `DWELL_TIME` | 2.0s | Seconds to stare before click |
| `SMOOTHING` | 8 | Movement smoothing (higher = smoother) |
| `DWELL_RADIUS` | 60px | How much movement is ignored during dwell |
| `ENABLE_CLICK` | true | Toggle dwell click on/off |

---

## 🛠️ Tech Stack

| Technology | Used For |
|-----------|---------|
| **MediaPipe Face Mesh** | 468-point face + iris landmark detection |
| **JavaScript / HTML5** | Web app frontend |
| **Python + OpenCV** | Desktop app, camera capture |
| **PyAutoGUI** | Real OS mouse control |
| **NumPy** | Math calculations |

---

## ⚠️ Known Limitations

- Works best in **good lighting**
- Accuracy improves after a few seconds of calibration
- Browser cannot move the **real OS cursor** — use Python app for that
- Fast2SMS CORS issue: Python app recommended for production use

---

## 👨‍💻 Author

**Gokul Raj G**
- GitHub: [@g-gokulraj69](https://github.com/g-gokulraj69)

---

## 📄 License

MIT License — Free to use and modify.

---

⭐ **Star this repo if it helped you!**
