import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import "./index.css";

const NAV_LINKS = ["Scene", "Controls", "About"];
const PRESETS = ["Normal", "High Contrast", "Dark Mode"] as const;
const MODEL_URL = "/3d-models/scene/antique-shelf.glb";
const CAT_URL = "/3d-models/hachimi/Cat01.glb";

const PRESET_VALUES: Record<
  (typeof PRESETS)[number],
  { ambient: number; contrast: number; background: string }
> = {
  Normal: { ambient: 0.65, contrast: 0.5, background: "#050a15" },
  "High Contrast": { ambient: 0.45, contrast: 0.85, background: "#010409" },
  "Dark Mode": { ambient: 0.35, contrast: 0.35, background: "#000009" },
};

const SCRATCH_BOX = new THREE.Box3();
const SCRATCH_CENTER = new THREE.Vector3();

const alignObjectToGround = (object: THREE.Object3D, dropOffset = 0): THREE.Box3 => {
  SCRATCH_BOX.setFromObject(object);
  SCRATCH_BOX.getCenter(SCRATCH_CENTER);
  object.position.sub(SCRATCH_CENTER);
  SCRATCH_BOX.setFromObject(object);
  const minY = SCRATCH_BOX.min.y;
  object.position.y -= minY + dropOffset;
  SCRATCH_BOX.setFromObject(object);
  return SCRATCH_BOX.clone();
};

const applyMeshDefaults = (object: THREE.Object3D, fallbackColor?: number) => {
  object.traverse((child: THREE.Object3D) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) {
      return;
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.forEach((material: THREE.Material | null | undefined) => {
      if (!material) {
        return;
      }
      const standard = material as THREE.MeshStandardMaterial;
      if (fallbackColor !== undefined && standard?.color) {
        standard.color.setHex(fallbackColor);
      }
      if (typeof standard.metalness === "number") {
        standard.metalness = Math.min(standard.metalness, 0.25);
      }
      if (typeof standard.roughness === "number") {
        standard.roughness = Math.min(Math.max(standard.roughness, 0.45), 0.9);
      }
    });
  });
};

type SceneBundle = {
  renderer: THREE.WebGLRenderer;
  camera: THREE.PerspectiveCamera;
  scene: THREE.Scene;
  ambientLight: THREE.AmbientLight;
  contrastLight: THREE.DirectionalLight;
  baseCameraPosition: THREE.Vector3;
};

export function App() {
  const [ambient, setAmbient] = useState(0.65);
  const [contrast, setContrast] = useState(0.5);
  const [preset, setPreset] = useState<(typeof PRESETS)[number]>("Normal");
  const [sceneLoaded, setSceneLoaded] = useState(false);
  const [sceneError, setSceneError] = useState<string | null>(null);
  const [cameraShake, setCameraShake] = useState(false);
  const sceneContainerRef = useRef<HTMLDivElement>(null);
  const sceneBundleRef = useRef<SceneBundle | null>(null);
  const shakeRef = useRef(cameraShake);
  const shelfInfoRef = useRef<{ topY: number }>({ topY: 0 });

  useEffect(() => {
    shakeRef.current = cameraShake;
  }, [cameraShake]);

  useEffect(() => {
    const container = sceneContainerRef.current;
    if (!container) return;

    setSceneLoaded(false);
    setSceneError(null);
    shelfInfoRef.current = { topY: 0 };

    let disposed = false;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(PRESET_VALUES[preset].background);

    const focusPoint = new THREE.Vector3(0, 0.3, 0);

    const camera = new THREE.PerspectiveCamera(34, container.clientWidth / container.clientHeight, 0.1, 220);
    camera.position.set(0.45, 1.15, 3.4);
    camera.lookAt(focusPoint);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xf5f5ff, 0.55 + ambient * 1.2);
    const contrastLight = new THREE.DirectionalLight(0xfdfbff, 0.95 + contrast * 1.4);
    contrastLight.position.set(1.8, 1.8, 1.6);
    contrastLight.castShadow = true;
    contrastLight.shadow.bias = -0.0005;
    contrastLight.shadow.mapSize.set(2048, 2048);

    const rimLight = new THREE.PointLight(0x38bdf8, 0.65, 6);
    rimLight.position.set(-1.4, 1.4, -0.8);

    const topLight = new THREE.SpotLight(0x22c55e, 0.45, 6, Math.PI / 3, 0.4);
    topLight.position.set(0, 3.2, 0.4);
    topLight.castShadow = true;

    scene.add(ambientLight, contrastLight, rimLight, topLight);
    scene.fog = new THREE.Fog(scene.background.getHex(), 6, 14);

    const grid = new THREE.GridHelper(6, 20, 0x22c55e, 0x1e293b);
    grid.position.y = -0.85;
    const gridMaterial = grid.material;
    if (Array.isArray(gridMaterial)) {
      gridMaterial.forEach(mat => {
        mat.transparent = true;
        mat.opacity = 0.12;
      });
    } else {
      gridMaterial.transparent = true;
      gridMaterial.opacity = 0.12;
    }
    scene.add(grid);

    const loader = new GLTFLoader();
    const catLoader = new GLTFLoader();
    const shelfGroup = new THREE.Group();
    const catGroup = new THREE.Group();
    scene.add(shelfGroup, catGroup);

    let shelfReady = false;
    let catReady = false;
    const markReady = () => {
      if (shelfReady && catReady) {
        setSceneError(null);
        setSceneLoaded(true);
      }
    };

    const mountCat = () => {
      const surfaceHeight = shelfInfoRef.current.topY;
      catGroup.clear();
      catLoader.load(
        CAT_URL,
        (gltf: GLTF) => {
          if (disposed) return;
          const cat = gltf.scene;
          cat.scale.setScalar(0.012);
          applyMeshDefaults(cat, 0xfef1cf);
          alignObjectToGround(cat);
          const catOffsetY = surfaceHeight + 0.02;
          cat.position.set(0.12, catOffsetY, 0.25);
          cat.rotation.y = Math.PI / 6;
          catGroup.add(cat);
          catReady = true;
          markReady();
        },
        undefined,
        (error: unknown) => {
          if (disposed) return;
          console.error("Failed to load cat GLB", error);
          setSceneError("Cat model failed to load");
        }
      );
    };

    loader.load(
      MODEL_URL,
      (gltf: GLTF) => {
        if (disposed) return;
        const model = gltf.scene;
        applyMeshDefaults(model);
        model.scale.setScalar(0.01);
        const box = alignObjectToGround(model);
        model.position.y = -0.75;
        model.rotation.y = Math.PI / 9;
        model.position.z = 0;
        shelfInfoRef.current.topY = model.position.y + box.max.y;
        shelfGroup.clear();
        shelfGroup.add(model);
        shelfReady = true;
        mountCat();
      },
      undefined,
      (error: unknown) => {
        if (disposed) return;
        console.error("Failed to load antique shelf GLB", error);
        setSceneError("Failed to load shelf");
      }
    );

    const baseCameraPosition = camera.position.clone();
    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      const elapsed = clock.getElapsedTime();

      if (shakeRef.current) {
        camera.position.x = baseCameraPosition.x + Math.sin(elapsed * 10) * 0.02;
        camera.position.y = baseCameraPosition.y + Math.cos(elapsed * 12) * 0.015;
      } else {
        camera.position.lerp(baseCameraPosition, 0.08);
      }

      camera.lookAt(focusPoint);

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    window.addEventListener("resize", handleResize);

    sceneBundleRef.current = {
      renderer,
      camera,
      scene,
      ambientLight,
      contrastLight,
      baseCameraPosition,
    };

    return () => {
      disposed = true;
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(frameId);
      sceneBundleRef.current = null;
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const bundle = sceneBundleRef.current;
    if (bundle) {
      bundle.ambientLight.intensity = 0.55 + ambient * 1.2;
    }
  }, [ambient]);

  useEffect(() => {
    const bundle = sceneBundleRef.current;
    if (bundle) {
      bundle.contrastLight.intensity = 0.95 + contrast * 1.4;
    }
  }, [contrast]);

  useEffect(() => {
    const bundle = sceneBundleRef.current;
    if (bundle) {
      const color = new THREE.Color(PRESET_VALUES[preset].background);
      bundle.scene.background = color;
      if (bundle.scene.fog) {
        bundle.scene.fog.color = color;
      }
    }
  }, [preset]);

  const handleHiss = () => {
    // TODO: triggerHiss()
  };

  const handleIdle = () => {
    // TODO: triggerIdle()
  };

  const handleCameraShake = () => {
    setCameraShake(prev => !prev);
  };

  const handlePresetChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const value = event.target.value as (typeof PRESETS)[number];
    setPreset(value);
    const presetValues = PRESET_VALUES[value];
    setAmbient(presetValues.ambient);
    setContrast(presetValues.contrast);
  };

  return (
    <div className="lab-shell">
      <header className="lab-header">
        <div className="brand">
          <span className="brand-dot" />
          Meowdie Lab
        </div>
        <nav className="nav-links" aria-label="Primary">
          {NAV_LINKS.map((link) => (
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
                  onChange={(event) => {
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
                  onChange={(event) => {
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
                {PRESETS.map((option) => (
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
