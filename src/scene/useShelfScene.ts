import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";

const SHELF_MODEL_URL = "/3d-models/scene/antique-shelf.glb";
const CAT_MODEL_URL = "/3d-models/hachimi/Cat01.glb";
const SHELF_SCALE = 0.0075;
const CAT_SCALE = 0.0025;
const MIN_RADIUS = 1.7;
const MAX_RADIUS = 5.6;

type SceneBundle = {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  ambientLight: THREE.AmbientLight;
  contrastLight: THREE.DirectionalLight;
};

type ShelfMetrics = {
  floorY: number;
  height: number;
  depth: number;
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
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    materials.forEach((material: THREE.Material | null | undefined) => {
      if (!material) return;
      const standard = material as THREE.MeshStandardMaterial;
      if (fallbackColor !== undefined && standard.color) {
        standard.color.setHex(fallbackColor);
      }
      if (typeof standard.metalness === "number") {
        standard.metalness = Math.min(standard.metalness, 0.25);
      }
      if (typeof standard.roughness === "number") {
        standard.roughness = THREE.MathUtils.clamp(standard.roughness, 0.45, 0.9);
      }
    });
  });
};

type UseShelfSceneOptions = {
  ambient: number;
  contrast: number;
  backgroundColor: string;
  cameraShake: boolean;
};

const DEFAULT_METRICS: ShelfMetrics = {
  floorY: 0,
  height: 1,
  depth: 0.6,
};

export function useShelfScene(options: UseShelfSceneOptions) {
  const [sceneLoaded, setSceneLoaded] = useState(false);
  const [sceneError, setSceneError] = useState<string | null>(null);
  const sceneContainerRef = useRef<HTMLDivElement>(null);
  const bundleRef = useRef<SceneBundle | null>(null);
  const shakeRef = useRef(options.cameraShake);
  const shelfMetricsRef = useRef<ShelfMetrics>(DEFAULT_METRICS);

  useEffect(() => {
    shakeRef.current = options.cameraShake;
  }, [options.cameraShake]);

  useEffect(() => {
    const container = sceneContainerRef.current;
    if (!container) return;

    let disposed = false;
    setSceneLoaded(false);
    setSceneError(null);
    shelfMetricsRef.current = DEFAULT_METRICS;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(options.backgroundColor);

    const focusPoint = new THREE.Vector3(0, 0.3, 0);
    const camera = new THREE.PerspectiveCamera(34, container.clientWidth / container.clientHeight, 0.1, 220);
    camera.position.set(0.45, 1.15, 3.8);
    camera.lookAt(focusPoint);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance"
    });
    // Optimization: Cap pixel ratio to 1.5 to reduce load on high-DPI screens
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8 + options.ambient * 0.5);
    const contrastLight = new THREE.DirectionalLight(0xffffff, 1.2 + options.contrast * 0.8);
    contrastLight.position.set(2, 4, 3);
    contrastLight.castShadow = true;
    contrastLight.shadow.bias = -0.0005;
    // Optimization: Reduce shadow map size
    contrastLight.shadow.mapSize.set(1024, 1024);

    // Pop style rim lights
    const rimLight = new THREE.PointLight(0xf472b6, 1.5, 8); // Pink rim
    rimLight.position.set(-2, 2, -1);

    const topLight = new THREE.SpotLight(0xfef08a, 1.2, 10, Math.PI / 4, 0.5); // Yellow top
    topLight.position.set(0, 5, 2);
    topLight.castShadow = true;

    scene.add(ambientLight, contrastLight, rimLight, topLight);
    // Removed fog for cleaner pop look
    // scene.fog = new THREE.Fog(scene.background.getHex(), 6, 14);

    // Updated grid to be more subtle/pop
    const grid = new THREE.GridHelper(8, 16, 0x3b82f6, 0xbae6fd);
    grid.position.y = -0.85;
    const gridMaterial = grid.material;
    if (Array.isArray(gridMaterial)) {
      gridMaterial.forEach(mat => {
        mat.transparent = true;
        mat.opacity = 0.3;
      });
    } else {
      gridMaterial.transparent = true;
      gridMaterial.opacity = 0.3;
    }
    scene.add(grid);

    const loader = new GLTFLoader();
    const shelfGroup = new THREE.Group();
    const catGroup = new THREE.Group();
    scene.add(shelfGroup, catGroup);

    const rotationSpeed = 0.0045;
    const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(focusPoint));
    spherical.radius = THREE.MathUtils.clamp(spherical.radius, MIN_RADIUS, MAX_RADIUS);
    const sphericalOffset = new THREE.Vector3();
    const shakeOffset = new THREE.Vector3();
    const lastPointer = new THREE.Vector2();
    const wheelListenerOptions: AddEventListenerOptions = { passive: false };
    let baseCameraPosition = new THREE.Vector3().copy(camera.position);
    let pointerActive = false;
    let activePointerId: number | null = null;

    const syncCameraFromSpherical = () => {
      spherical.phi = THREE.MathUtils.clamp(spherical.phi, 0.35, Math.PI / 1.45);
      spherical.radius = THREE.MathUtils.clamp(spherical.radius, MIN_RADIUS, MAX_RADIUS);
      sphericalOffset.setFromSpherical(spherical);
      baseCameraPosition = new THREE.Vector3().copy(focusPoint).add(sphericalOffset);
      camera.position.copy(baseCameraPosition);
      camera.lookAt(focusPoint);
    };

    syncCameraFromSpherical();

    container.style.cursor = "grab";
    container.style.touchAction = "none";

    const handlePointerDown = (event: PointerEvent) => {
      if (pointerActive) return;
      pointerActive = true;
      activePointerId = event.pointerId;
      lastPointer.set(event.clientX, event.clientY);
      container.setPointerCapture(event.pointerId);
      container.style.cursor = "grabbing";
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!pointerActive || event.pointerId !== activePointerId) return;
      const deltaX = event.clientX - lastPointer.x;
      const deltaY = event.clientY - lastPointer.y;
      lastPointer.set(event.clientX, event.clientY);
      spherical.theta -= deltaX * rotationSpeed;
      spherical.phi += deltaY * rotationSpeed;
      syncCameraFromSpherical();
    };

    const endPointerInteraction = (event: PointerEvent) => {
      if (event.pointerId !== activePointerId) return;
      pointerActive = false;
      activePointerId = null;
      try {
        container.releasePointerCapture(event.pointerId);
      } catch {
        // No-op
      }
      container.style.cursor = "grab";
    };

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      spherical.radius += event.deltaY * 0.0025;
      syncCameraFromSpherical();
    };

    container.addEventListener("pointerdown", handlePointerDown);
    container.addEventListener("pointermove", handlePointerMove);
    container.addEventListener("pointerup", endPointerInteraction);
    container.addEventListener("pointerleave", endPointerInteraction);
    container.addEventListener("pointercancel", endPointerInteraction);
    container.addEventListener("wheel", handleWheel, wheelListenerOptions);

    const computeMiddleShelfY = () => shelfMetricsRef.current.floorY + shelfMetricsRef.current.height * 0.45;

    Promise.all([loader.loadAsync(SHELF_MODEL_URL), loader.loadAsync(CAT_MODEL_URL)])
      .then(([shelfGLTF, catGLTF]: [GLTF, GLTF]) => {
        if (disposed) return;

        const shelf = shelfGLTF.scene;
        shelf.scale.setScalar(SHELF_SCALE);
        applyMeshDefaults(shelf);
        shelf.updateMatrixWorld(true);
        const box = alignObjectToGround(shelf);
        const height = box.max.y - box.min.y;
        const depth = box.max.z - box.min.z;
        shelf.position.y = -0.75;
        shelf.rotation.y = Math.PI / 12;
        shelfMetricsRef.current = {
          floorY: shelf.position.y,
          height,
          depth,
        };
        shelfGroup.clear();
        shelfGroup.add(shelf);

        const cat = catGLTF.scene;
        applyMeshDefaults(cat, 0xfef1cf);
        cat.scale.setScalar(CAT_SCALE);
        alignObjectToGround(cat);
        const surfaceHeight = computeMiddleShelfY();
        const depthOffset = Math.min(shelfMetricsRef.current.depth * -0.05, -0.05);
        cat.position.set(0, surfaceHeight + 0.40, depthOffset + 0.15);
        cat.rotation.y = Math.PI / 18;
        catGroup.clear();
        catGroup.add(cat);

        setSceneLoaded(true);
        setSceneError(null);
      })
      .catch((error: unknown) => {
        if (disposed) return;
        console.error("Failed to load scene assets", error);
        setSceneError("Failed to load scene assets");
      });

    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      const elapsed = clock.getElapsedTime();

      if (shakeRef.current && !pointerActive) {
        shakeOffset.set(
          Math.sin(elapsed * 9.5) * 0.03,
          Math.cos(elapsed * 12.2) * 0.02,
          Math.sin(elapsed * 8.1) * 0.028
        );
        camera.position.copy(baseCameraPosition).add(shakeOffset);
        camera.lookAt(focusPoint);
      } else if (!pointerActive) {
        camera.position.copy(baseCameraPosition);
        camera.lookAt(focusPoint);
      }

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

    bundleRef.current = {
      renderer,
      scene,
      ambientLight,
      contrastLight,
    };

    return () => {
      disposed = true;
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(frameId);
      container.removeEventListener("pointerdown", handlePointerDown);
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerup", endPointerInteraction);
      container.removeEventListener("pointerleave", endPointerInteraction);
      container.removeEventListener("pointercancel", endPointerInteraction);
      container.removeEventListener("wheel", handleWheel, wheelListenerOptions);
      bundleRef.current = null;
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const bundle = bundleRef.current;
    if (bundle) {
      bundle.ambientLight.intensity = 0.55 + options.ambient * 1.2;
    }
  }, [options.ambient]);

  useEffect(() => {
    const bundle = bundleRef.current;
    if (bundle) {
      bundle.contrastLight.intensity = 0.95 + options.contrast * 1.4;
    }
  }, [options.contrast]);

  useEffect(() => {
    const bundle = bundleRef.current;
    if (bundle) {
      const color = new THREE.Color(options.backgroundColor);
      bundle.scene.background = color;
      if (bundle.scene.fog) {
        bundle.scene.fog.color = color;
      }
    }
  }, [options.backgroundColor]);

  return { sceneContainerRef, sceneLoaded, sceneError };
}
