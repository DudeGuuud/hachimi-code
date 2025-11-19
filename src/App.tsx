import { useState, type ChangeEvent } from "react";
import "./index.css";
import { useShelfScene } from "./scene/useShelfScene";
import { ClickSparkle } from "./components/ClickSparkle";
import { LoadingOverlay } from "./components/LoadingOverlay";

const NAV_LINKS = ["场景", "控制", "关于"];
const PRESETS = ["白日梦", "日落", "午夜"] as const;

const PRESET_VALUES: Record<
  (typeof PRESETS)[number],
  { ambient: number; contrast: number; background: string }
> = {
  白日梦: { ambient: 0.8, contrast: 0.6, background: "#fef08a" },
  日落: { ambient: 0.6, contrast: 0.9, background: "#f472b6" },
  午夜: { ambient: 0.4, contrast: 0.8, background: "#3b82f6" },
};

export function App() {
  const [ambient, setAmbient] = useState(0.8);
  const [contrast, setContrast] = useState(0.6);
  const [preset, setPreset] = useState<(typeof PRESETS)[number]>("白日梦");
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
      <ClickSparkle />
      <header className="lab-header">
        <div className="brand">
          <span className="brand-dot" />
          耄耋圣战场-哈工大动物行为实验室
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
            {!sceneLoaded && <LoadingOverlay />}
          </div>
        </section>

        <section className="controls-panel" aria-label="Control center">
          <article className="control-card">
            <header className="card-header">
              <h2>耄耋控制面板</h2>
              <p>让它弹跳起来！</p>
            </header>

            <div className="control-group">
              <button className="primary-button" type="button" onClick={handleHiss}>
                哈气！(播放动画)
              </button>
              <button className="ghost-button" type="button" onClick={handleIdle}>
                休息模式 (待机)
              </button>
              <button className="outline-button" type="button" onClick={handleCameraShake}>
                {cameraShake ? "停止摇晃" : "开始摇晃"} (镜头晃动)
              </button>
            </div>

            <div className="control-group">
              <label className="slider-label">
                亮度 (环境光)
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={ambient}
                  onChange={event => {
                    const value = parseFloat(event.target.value);
                    setAmbient(value);
                  }}
                />
                <span>{ambient.toFixed(2)}</span>
              </label>

              <label className="slider-label">
                戏剧感 / 阴影 (对比度)
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={contrast}
                  onChange={event => {
                    const value = parseFloat(event.target.value);
                    setContrast(value);
                  }}
                />
                <span>{contrast.toFixed(2)}</span>
              </label>
            </div>

            <label className="select-label">
              氛围预设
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
              <h2>梦境日志</h2>
            </header>
            <ul>
              <li>胡须检测到高浓度可爱值。</li>
              <li>氛围已校准至最大波普感。</li>
              <li>预测 100% 概率出现疯跑。</li>
              <li>所有系统准备就绪，即将午睡。</li>
            </ul>
          </article>
        </section>
      </main>
    </div>
  );
}

export default App;
