import { useState, type ChangeEvent } from "react";
import "./index.css";
import { useShelfScene } from "./scene/useShelfScene";

const NAV_LINKS = ["Scene", "Controls", "About"];
const PRESETS = ["Normal", "High Contrast", "Dark Mode"] as const;

const PRESET_VALUES: Record<
  (typeof PRESETS)[number],
  { ambient: number; contrast: number; background: string }
> = {
  Normal: { ambient: 0.65, contrast: 0.5, background: "#050a15" },
  "High Contrast": { ambient: 0.45, contrast: 0.85, background: "#010409" },
  "Dark Mode": { ambient: 0.35, contrast: 0.35, background: "#000009" },
};

export function App() {
  const [ambient, setAmbient] = useState(0.65);
  const [contrast, setContrast] = useState(0.5);
  const [preset, setPreset] = useState<(typeof PRESETS)[number]>("Normal");
  const [cameraShake, setCameraShake] = useState(false);

  const presetTheme = PRESET_VALUES[preset];

  const { sceneContainerRef, sceneLoaded, sceneError } = useShelfScene({
    ambient,
    contrast,
    backgroundColor: presetTheme.background,
    cameraShake,
  });

  const handleHiss = () => {
    // TODO: triggerHiss()
  };

  const handleIdle = () => {
    // TODO: triggerIdle()
  };

  const handleCameraShake = () => {
    setCameraShake(prev => !prev);
  };

  const handlePresetChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value as (typeof PRESETS)[number];
    setPreset(value);
    setAmbient(PRESET_VALUES[value].ambient);
    setContrast(PRESET_VALUES[value].contrast);
  };

  return (
    <div className="lab-shell">
      <header className="lab-header">
        <div className="brand">
          <span className="brand-dot" />
          Meowdie Lab
        </div>
        <nav className="nav-links" aria-label="Primary">
          {NAV_LINKS.map(link => (
            <button key={link} className="nav-button" type="button">
              {link}
            </button>
          ))}
        </nav>
      </header>

      <main className="lab-main">
        <section className="scene-panel" aria-label="Scene preview">
          <div className="scene-container" ref={sceneContainerRef}>
            {!sceneLoaded && (
              <div className="scene-overlay" aria-live="polite">
                {sceneError ?? "Calibrating shelf hologram..."}
              </div>
            )}
          </div>
        </section>

        <section className="controls-panel" aria-label="Control center">
          <article className="control-card">
            <header className="card-header">
              <h2>Scene Controls</h2>
              <p>Shaping feline physics + optics</p>
            </header>

            <div className="control-group">
              <button className="primary-button" type="button" onClick={handleHiss}>
                Hiss Animation（播放哈气）
              </button>
              <button className="ghost-button" type="button" onClick={handleIdle}>
                Idle Animation（待机）
              </button>
              <button className="outline-button" type="button" onClick={handleCameraShake}>
                Toggle Camera Shake（相机抖动{cameraShake ? "关闭" : "开启"}）
              </button>
            </div>

            <div className="control-group">
              <label className="slider-label">
                环境光强度
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={ambient}
                  onChange={event => {
                    const value = parseFloat(event.target.value);
                    setAmbient(value);
                    // TODO: setAmbientLight(value)
                  }}
                />
                <span>{ambient.toFixed(2)}</span>
              </label>

              <label className="slider-label">
                阴影 / 对比度
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={contrast}
                  onChange={event => {
                    const value = parseFloat(event.target.value);
                    setContrast(value);
                    // TODO: setShadowContrast(value)
                  }}
                />
                <span>{contrast.toFixed(2)}</span>
              </label>
            </div>

            <label className="select-label">
              场景预设
              <select value={preset} onChange={handlePresetChange}>
                {PRESETS.map(option => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </article>

          <article className="info-card">
            <header className="card-header">
              <h2>Scene Description</h2>
            </header>
            <ul>
              <li>Thermal sensors log whisker interference patterns live.</li>
              <li>Atmospheric haze tuned for silhouette dramatics.</li>
              <li>Predictive AI projects mood three seconds forward.</li>
              <li>Manual overrides recorded for audit in the lab console.</li>
            </ul>
          </article>
        </section>
      </main>

      <footer className="lab-footer">Powered by Next.js / React / Three.js</footer>
    </div>
  );
}

export default App;
