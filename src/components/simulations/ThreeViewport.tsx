import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, RotateCcw, Eye } from 'lucide-react';

export interface ThreeSceneContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  subjectGroup: THREE.Group;
  isSoftwareGl: boolean;
  setHoverTarget: (objects: THREE.Object3D[]) => void;
}

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

interface ThreeViewportProps {
  title: string;
  heightClass?: string;
  backgroundHex?: number;
  presets?: CameraPreset[];
  onInitScene: (ctx: ThreeSceneContext) => (() => void) | void;
  onUpdateScene?: (ctx: ThreeSceneContext, delta: number, elapsed: number) => void;
  onSelectPart?: (partInfo: { name: string; detail: string } | null) => void;
  dockContent?: React.ReactNode;
  selectedPart?: { name: string; detail: string } | null;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
  grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
  grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.12)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const DEFAULT_PRESETS: CameraPreset[] = [
  { id: 'iso', label: 'Isometric', position: [3.6, 2.7, 3.8], target: [0, 0.4, 0] },
  { id: 'front', label: 'Front', position: [0, 1.4, 4.8], target: [0, 0.4, 0] },
  { id: 'top', label: 'Top', position: [0, 5.2, 0.01], target: [0, 0, 0] },
];

export const ThreeViewport: React.FC<ThreeViewportProps> = ({
  title,
  heightClass = 'h-[430px] lg:h-[470px]',
  backgroundHex = 0xf1f5f9,
  presets = DEFAULT_PRESETS,
  onInitScene,
  onUpdateScene,
  onSelectPart,
  dockContent,
  selectedPart,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const updateCbRef = useRef(onUpdateScene);
  const selectCbRef = useRef(onSelectPart);
  updateCbRef.current = onUpdateScene;
  selectCbRef.current = onSelectPart;

  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [hoveredName, setHoveredName] = useState<string | null>(null);

  const cameraTargetRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...presets[0].position),
    target: new THREE.Vector3(...presets[0].target),
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(300, container.clientWidth);
    const height = Math.max(280, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(backgroundHex);
    scene.fog = new THREE.Fog(backgroundHex, 12, 28);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 60);
    camera.position.set(...presets[0].position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Mandatory studio environment reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Three-point warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x94a3b8, 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.5);
    keyLight.position.set(4.5, 6.5, 4.0);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -3.5;
      keyLight.shadow.camera.right = 3.5;
      keyLight.shadow.camera.top = 3.5;
      keyLight.shadow.camera.bottom = -3.5;
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 18;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xcffafe, 0.65);
    rimLight.position.set(-4.5, 3.2, -4.0);
    scene.add(rimLight);

    // Floor grid & soft radial contact shadow plane
    const gridHelper = new THREE.GridHelper(10, 20, 0xcbd5e1, 0xe2e8f0);
    gridHelper.position.y = -0.02;
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.55;
    scene.add(gridHelper);

    const shadowTex = createContactShadowTexture();
    const contactPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 4.6),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.75,
      })
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = 0.001;
    scene.add(contactPlane);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.4;
    controls.maxDistance = 11;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(...presets[0].target);
    controls.update();

    controls.addEventListener('start', () => {
      cameraTargetRef.current.active = false;
    });

    const subjectGroup = new THREE.Group();
    scene.add(subjectGroup);

    let hoverTargets: THREE.Object3D[] = [];
    const ctx: ThreeSceneContext = {
      scene,
      camera,
      renderer,
      subjectGroup,
      isSoftwareGl,
      setHoverTarget: (objs: THREE.Object3D[]) => {
        hoverTargets = objs;
      },
    };

    const userCleanup = onInitScene(ctx);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting for clickable/hoverable parts
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let lastHoverCheck = 0;

    const getHitPart = (clientX: number, clientY: number) => {
      if (hoverTargets.length === 0) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hoverTargets, true);
      if (hits.length === 0) return null;
      let curr: THREE.Object3D | null = hits[0].object;
      while (curr) {
        if (curr.userData && curr.userData.partName) {
          return {
            name: String(curr.userData.partName),
            detail: String(curr.userData.partDetail || ''),
          };
        }
        curr = curr.parent;
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 60) return;
      lastHoverCheck = now;
      const part = getHitPart(e.clientX, e.clientY);
      setHoveredName(part ? part.name : null);
      renderer.domElement.style.cursor = part ? 'pointer' : 'grab';
    };

    let downPos = { x: 0, y: 0 };
    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist < 6 && selectCbRef.current) {
        const part = getHitPart(e.clientX, e.clientY);
        selectCbRef.current(part);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(280, entry.contentRect.width);
        const h = Math.max(260, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      if (cameraTargetRef.current.active) {
        const lambda = 6.5;
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          cameraTargetRef.current.pos.x,
          lambda,
          delta
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          cameraTargetRef.current.pos.y,
          lambda,
          delta
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          cameraTargetRef.current.pos.z,
          lambda,
          delta
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          cameraTargetRef.current.target.x,
          lambda,
          delta
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          cameraTargetRef.current.target.y,
          lambda,
          delta
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          cameraTargetRef.current.target.z,
          lambda,
          delta
        );

        if (
          camera.position.distanceTo(cameraTargetRef.current.pos) < 0.02 &&
          controls.target.distanceTo(cameraTargetRef.current.target) < 0.02
        ) {
          cameraTargetRef.current.active = false;
        }
      }

      controls.update();
      if (updateCbRef.current) {
        updateCbRef.current(ctx, delta, elapsed);
      }
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      if (userCleanup) userCleanup();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      envRT.dispose();
      shadowTex.dispose();
      controls.dispose();
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyPreset = (p: CameraPreset) => {
    cameraTargetRef.current.pos.set(...p.position);
    cameraTargetRef.current.target.set(...p.target);
    cameraTargetRef.current.active = true;
  };

  return (
    <div className={`relative w-full ${heightClass} rounded-xl border border-slate-200 bg-slate-100 overflow-hidden select-none`}>
      {/* Dedicated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-100 text-slate-700 p-6 text-center z-20">
          <Eye className="w-8 h-8 text-slate-400 mb-2" />
          <p className="text-sm font-semibold">3D WebGL Context Interrupted</p>
          <p className="text-xs text-slate-500 mt-1">Waiting for graphics hardware restoration.</p>
        </div>
      )}

      {/* Minimal Top-Left Context Label (No backdrop-filter over WebGL) */}
      <div className="absolute top-3 left-3 z-10 pointer-events-none flex flex-col gap-1.5">
        <div className="bg-white/92 border border-slate-200 rounded-lg px-3 py-1.5 shadow-xs">
          <span className="text-xs font-semibold text-slate-800">{title}</span>
          <span className="text-[11px] text-slate-500 ml-2">Drag to orbit · Scroll to zoom</span>
        </div>
        {hoveredName && (
          <div className="bg-slate-900/90 text-white rounded-md px-2.5 py-1 text-xs font-medium w-fit">
            Inspect: {hoveredName}
          </div>
        )}
      </div>

      {/* Selected Part Callout (Top-Right compact card only when user clicks a 3D part) */}
      {selectedPart && (
        <div className="absolute top-3 right-3 z-10 max-w-xs bg-white/95 border border-slate-200 rounded-lg p-3 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-xs font-bold text-slate-900">{selectedPart.name}</h4>
            <button
              type="button"
              onClick={() => onSelectPart?.(null)}
              className="text-xs text-slate-400 hover:text-slate-700 px-1"
              aria-label="Close part details"
            >
              ×
            </button>
          </div>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{selectedPart.detail}</p>
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[94%]">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="mb-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-t-md bg-white/95 border border-b-0 border-slate-200 text-[11px] font-medium text-slate-600 hover:text-slate-900 shadow-xs whitespace-nowrap"
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {dockOpen && (
          <div className="bg-white/95 border border-slate-200 rounded-xl px-3 py-2 shadow-sm flex flex-wrap items-center justify-center gap-2">
            <div className="flex items-center gap-1 border-r border-slate-200 pr-2">
              {presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p)}
                  className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {p.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => applyPreset(presets[0])}
                title="Reset Camera"
                className="p-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
            {dockContent}
          </div>
        )}
      </div>
    </div>
  );
};
