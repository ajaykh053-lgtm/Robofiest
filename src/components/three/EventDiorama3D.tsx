import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { VisualModelType } from '../../types/robofiesta';

interface EventDiorama3DProps {
  visualType: VisualModelType;
  fallbackImage?: string;
  eventName: string;
  interactive?: boolean;
  heightClass?: string;
}

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function EventDiorama3D({
  visualType,
  fallbackImage,
  eventName,
  interactive = true,
  heightClass = 'h-[320px] sm:h-[380px]',
}: EventDiorama3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const sceneRefs = useRef<{
    subjectGroup: THREE.Group;
    disposeModel: () => void;
  } | null>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || reducedMotion) return;

    const isSoftwareGl = detectSoftwareGl();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const canvas = renderer.domElement;
    const onLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onRestored = () => setWebglFailed(false);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = container.clientWidth || 480;
    const h = container.clientHeight || 340;
    renderer.setSize(w, h);
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0d14, 0.055);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 80);
    camera.position.set(3.5, 2.5, 4.0);

    const controls = new OrbitControls(camera, canvas);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enabled = interactive;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, 0.55, 0);
    controls.update();

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.7);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff3e0, 2.1);
    key.position.set(4, 7, 4);
    key.castShadow = !isSoftwareGl;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x06b6d4, 1.8);
    rim.position.set(-4, 3, -4);
    scene.add(rim);

    // Pedestal
    const baseGeo = new THREE.CylinderGeometry(2.0, 2.15, 0.14, 40);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.72,
      metalness: 0.35,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = -0.07;
    baseMesh.receiveShadow = true;
    scene.add(baseMesh);

    const ringGeo = new THREE.RingGeometry(1.82, 1.87, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.015;
    scene.add(ringMesh);

    const subjectGroup = new THREE.Group();
    scene.add(subjectGroup);

    const currentDisposables: { dispose: () => void }[] = [];
    const disposeModel = () => {
      while (subjectGroup.children.length > 0) {
        subjectGroup.remove(subjectGroup.children[0]);
      }
      while (currentDisposables.length > 0) {
        currentDisposables.pop()?.dispose();
      }
    };

    sceneRefs.current = { subjectGroup, disposeModel };

    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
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
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.getElapsedTime();

      subjectGroup.rotation.y += dt * 0.38;
      const pulseTarget = subjectGroup.getObjectByName('animatedCore');
      if (pulseTarget) {
        pulseTarget.position.y = pulseTarget.userData.baseY + Math.sin(t * 2.2) * 0.08;
        pulseTarget.rotation.y = t * 0.9;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    // Build initial model immediately
    buildEventDiorama(visualType, subjectGroup, currentDisposables);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    frameId = requestAnimationFrame(tick);

    const ro = new ResizeObserver(() => {
      if (!container || disposed) return;
      const nw = container.clientWidth || 480;
      const nh = container.clientHeight || 340;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      disposeModel();
      baseGeo.dispose();
      baseMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      controls.dispose();
      if (canvas.parentElement === container) container.removeChild(canvas);
      renderer.dispose();
      sceneRefs.current = null;
    };
  }, [interactive, reducedMotion]);

  // Swap 3D subject smoothly whenever visualType changes without tearing down WebGL context
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    refs.disposeModel();
    const disposables: { dispose: () => void }[] = [];
    buildEventDiorama(visualType, refs.subjectGroup, disposables);
    refs.disposeModel = () => {
      while (refs.subjectGroup.children.length > 0) {
        refs.subjectGroup.remove(refs.subjectGroup.children[0]);
      }
      while (disposables.length > 0) {
        disposables.pop()?.dispose();
      }
    };
  }, [visualType]);

  if (webglFailed || reducedMotion) {
    return (
      <div
        className={`relative ${heightClass} w-full overflow-hidden rounded-xl border border-slate-300/60 dark:border-white/10 bg-[#0B0F17] flex items-center justify-center`}
      >
        {fallbackImage ? (
          <img
            src={fallbackImage}
            alt={eventName}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="p-6 text-center">
            <p className="font-display text-lg font-semibold text-white">{eventName}</p>
            <p className="mt-1 text-xs text-slate-400">Interactive 3D Viewport Preview</p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative ${heightClass} w-full overflow-hidden rounded-xl border border-slate-300/60 dark:border-white/10 bg-[#0B0F17]`}
    >
      <div
        ref={mountRef}
        className={`h-full w-full ${interactive ? 'cursor-grab active:cursor-grabbing' : ''}`}
      />
      {interactive && (
        <div className="pointer-events-none absolute bottom-3 left-3 text-[11px] font-mono text-slate-400">
          Drag to inspect 3D arena
        </div>
      )}
    </div>
  );
}

function buildEventDiorama(
  type: VisualModelType,
  group: THREE.Group,
  disposables: { dispose: () => void }[]
) {
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const titanium = track(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.22 })
  );
  const darkMetal = track(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.42 })
  );
  const matteCarbon = track(
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.2, roughness: 0.78 })
  );
  const cyanGlow = track(
    new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );
  const amberGlow = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 1.1,
      roughness: 0.28,
    })
  );

  if (type === 'robo-race') {
    // Track curve + robotic racer chassis + spoiler + LIDAR dome
    const trackArc = new THREE.Mesh(
      track(new THREE.TorusGeometry(1.15, 0.22, 8, 36, Math.PI * 1.4)),
      matteCarbon
    );
    trackArc.rotation.x = Math.PI / 2;
    trackArc.scale.set(1, 1, 0.25);
    trackArc.position.y = 0.05;
    group.add(trackArc);

    const chassis = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.2, 0.78)), darkMetal);
    chassis.position.y = 0.34;
    group.add(chassis);

    const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 0.18, 0.56)), titanium);
    canopy.position.set(-0.1, 0.52, 0);
    group.add(canopy);

    const spoiler = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.04, 0.88)), cyanGlow);
    spoiler.position.set(-0.75, 0.62, 0);
    group.add(spoiler);

    const wheelGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 20));
    wheelGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.5, 0.45],
      [0.5, 0.45],
      [-0.5, -0.45],
      [0.5, -0.45],
    ]) {
      const w = new THREE.Mesh(wheelGeo, matteCarbon);
      w.position.set(wx, 0.24, wz);
      group.add(w);
    }
    return;
  }

  if (type === 'robo-sumo') {
    // Circular Dohyo ring + two opposing wedge sumo bots
    const dohyo = new THREE.Mesh(track(new THREE.CylinderGeometry(1.45, 1.5, 0.12, 36)), matteCarbon);
    dohyo.position.y = 0.06;
    group.add(dohyo);

    const dohyoRim = new THREE.Mesh(track(new THREE.TorusGeometry(1.42, 0.04, 12, 48)), titanium);
    dohyoRim.rotation.x = Math.PI / 2;
    dohyoRim.position.y = 0.13;
    group.add(dohyoRim);

    const makeBot = (x: number, rotY: number, accent: THREE.Material) => {
      const bot = new THREE.Group();
      bot.position.set(x, 0.28, 0);
      bot.rotation.y = rotY;
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.26, 0.62)), darkMetal);
      const wedge = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.16, 0.64)), titanium);
      wedge.position.set(0.38, -0.06, 0);
      wedge.rotation.z = -0.4;
      const beacon = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.06, 0.4)), accent);
      beacon.position.y = 0.16;
      bot.add(body, wedge, beacon);
      group.add(bot);
    };

    makeBot(-0.58, 0, cyanGlow);
    makeBot(0.58, Math.PI, amberGlow);
    return;
  }

  if (type === 'build-your-web') {
    // Engineering desk + dual curved workstation screens + mechanical keyboard + floating cube core
    const desk = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.1, 1.1)), darkMetal);
    desk.position.y = 0.32;
    group.add(desk);

    const stand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.12, 0.45, 16)), titanium);
    stand.position.set(0, 0.58, -0.26);
    group.add(stand);

    const makeScreen = (x: number, rotY: number) => {
      const frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.52, 0.05)), matteCarbon);
      frame.position.set(x, 0.85, -0.2);
      frame.rotation.y = rotY;
      const panel = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.44, 0.06)), cyanGlow);
      panel.position.set(x, 0.85, -0.19);
      panel.rotation.y = rotY;
      group.add(frame, panel);
    };
    makeScreen(-0.49, 0.18);
    makeScreen(0.49, -0.18);

    const keyboard = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 0.05, 0.26)), titanium);
    keyboard.position.set(0, 0.4, 0.2);
    group.add(keyboard);

    const holoCube = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.18, 0)), amberGlow);
    holoCube.name = 'animatedCore';
    holoCube.userData.baseY = 1.35;
    holoCube.position.set(0, 1.35, 0.1);
    group.add(holoCube);
    return;
  }

  if (type === 'save-the-egg') {
    // Tetrahedral impact-protection truss lander + inner golden egg capsule
    const frame = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.75, 0)),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })
    );
    disposables.push(frame.material);
    frame.position.y = 0.82;
    group.add(frame);

    const eggGeo = track(new THREE.SphereGeometry(0.24, 24, 24));
    eggGeo.scale(0.85, 1.25, 0.85);
    const egg = new THREE.Mesh(eggGeo, amberGlow);
    egg.name = 'animatedCore';
    egg.userData.baseY = 0.82;
    egg.position.y = 0.82;
    group.add(egg);

    const pad = new THREE.Mesh(track(new THREE.CylinderGeometry(1.1, 1.2, 0.1, 24)), darkMetal);
    pad.position.y = 0.05;
    group.add(pad);
    return;
  }

  if (type === 'waste-drift') {
    // Recycled bottle-chassis + CD wheels + inflated propulsion balloon sphere
    const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.22, 1.25, 16)), titanium);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.34;
    group.add(body);

    const balloon = new THREE.Mesh(track(new THREE.SphereGeometry(0.42, 24, 20)), amberGlow);
    balloon.scale.set(1.25, 0.9, 0.9);
    balloon.position.set(-0.55, 0.72, 0);
    group.add(balloon);

    const discGeo = track(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 24));
    discGeo.rotateX(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.45, 0.32],
      [0.45, 0.32],
      [-0.45, -0.32],
      [0.45, -0.32],
    ]) {
      const wheel = new THREE.Mesh(discGeo, cyanGlow);
      wheel.position.set(wx, 0.28, wz);
      group.add(wheel);
    }
    return;
  }

  if (type === 'ctf' || type === 'code-battle' || type === 'bug-squash') {
    // Rotating cryptographic torus lock / algorithmic matrix cubes
    const outerRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.82, 0.08, 16, 48)), titanium);
    outerRing.position.y = 0.88;
    group.add(outerRing);

    const innerRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.56, 0.06, 16, 40)), cyanGlow);
    innerRing.position.y = 0.88;
    innerRing.rotation.x = Math.PI / 3;
    group.add(innerRing);

    const core = new THREE.Mesh(
      track(
        type === 'bug-squash'
          ? new THREE.IcosahedronGeometry(0.32, 0)
          : new THREE.BoxGeometry(0.42, 0.42, 0.42)
      ),
      type === 'bug-squash' ? amberGlow : darkMetal
    );
    core.name = 'animatedCore';
    core.userData.baseY = 0.88;
    core.position.y = 0.88;
    group.add(core);
    return;
  }

  if (type === 'chess') {
    // 4x4 dark slate board + sculpted lathe King & Pawn pieces
    const board = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.12, 1.75)), matteCarbon);
    board.position.y = 0.08;
    group.add(board);

    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.24, 0),
      new THREE.Vector2(0.2, 0.15),
      new THREE.Vector2(0.11, 0.45),
      new THREE.Vector2(0.16, 0.65),
      new THREE.Vector2(0.12, 0.85),
      new THREE.Vector2(0, 0.92),
    ];
    const kingGeo = track(new THREE.LatheGeometry(pts, 24));
    const kingCyan = new THREE.Mesh(kingGeo, titanium);
    kingCyan.position.set(-0.35, 0.14, -0.2);
    const kingDark = new THREE.Mesh(kingGeo, darkMetal);
    kingDark.position.set(0.38, 0.14, 0.25);
    kingDark.scale.setScalar(0.84);
    const crown = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.1, 0)), cyanGlow);
    crown.position.set(-0.35, 1.15, -0.2);
    group.add(kingCyan, kingDark, crown);
    return;
  }

  if (type === 'clash-royale') {
    // Twin stone arena towers + central bridge + crown prism
    const bridge = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 0.1, 1.8)), titanium);
    bridge.position.y = 0.12;
    group.add(bridge);

    const towerGeo = track(new THREE.BoxGeometry(0.55, 0.95, 0.55));
    const t1 = new THREE.Mesh(towerGeo, darkMetal);
    t1.position.set(0, 0.55, -0.78);
    const t2 = new THREE.Mesh(towerGeo, darkMetal);
    t2.position.set(0, 0.55, 0.78);
    const crown = new THREE.Mesh(track(new THREE.ConeGeometry(0.24, 0.35, 4)), amberGlow);
    crown.name = 'animatedCore';
    crown.userData.baseY = 1.3;
    crown.position.set(0, 1.3, 0);
    group.add(t1, t2, crown);
    return;
  }

  if (type === 'fifa') {
    // Pitch platform + goal posts + geodesic football sphere
    const pitch = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.08, 1.4)), darkMetal);
    pitch.position.y = 0.06;
    group.add(pitch);

    const ball = new THREE.Mesh(track(new THREE.IcosahedronGeometry(0.32, 1)), titanium);
    ball.name = 'animatedCore';
    ball.userData.baseY = 0.65;
    ball.position.y = 0.65;
    group.add(ball);

    const postGeo = track(new THREE.BoxGeometry(0.06, 0.65, 0.06));
    const p1 = new THREE.Mesh(postGeo, cyanGlow);
    p1.position.set(-0.92, 0.4, -0.45);
    const p2 = new THREE.Mesh(postGeo, cyanGlow);
    p2.position.set(-0.92, 0.4, 0.45);
    const crossbar = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.06, 0.96)), cyanGlow);
    crossbar.position.set(-0.92, 0.72, 0);
    group.add(p1, p2, crossbar);
    return;
  }

  if (type === 'minecraft') {
    // Voxel podium blocks + isometric crystal block
    const blockGeo = track(new THREE.BoxGeometry(0.52, 0.52, 0.52));
    const b1 = new THREE.Mesh(blockGeo, matteCarbon);
    b1.position.set(-0.35, 0.26, 0.2);
    const b2 = new THREE.Mesh(blockGeo, darkMetal);
    b2.position.set(0.25, 0.26, -0.18);
    const b3 = new THREE.Mesh(blockGeo, titanium);
    b3.position.set(0, 0.78, 0);
    const crystal = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.34, 0.34)), cyanGlow);
    crystal.name = 'animatedCore';
    crystal.userData.baseY = 1.32;
    crystal.position.set(0, 1.32, 0);
    group.add(b1, b2, b3, crystal);
    return;
  }

  if (type === 'bgmi' || type === 'valorant' || type === 'free-fire') {
    // Tactical supply drop crates + rotating holographic target reticle
    const crate1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.55, 0.85)), darkMetal);
    crate1.position.set(-0.22, 0.28, 0.1);
    const crate2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.45, 0.55)), titanium);
    crate2.position.set(0.45, 0.24, -0.25);

    const beacon = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.42, 0.04, 12, 32)),
      type === 'valorant' ? amberGlow : cyanGlow
    );
    beacon.name = 'animatedCore';
    beacon.userData.baseY = 1.08;
    beacon.position.set(0, 1.08, 0);
    group.add(crate1, crate2, beacon);
    return;
  }

  if (type === 'ipl-auction' || type === 'moneyball' || type === 'tech-auction') {
    // Auction podium + gavel + orbital valuation rings
    const podium = new THREE.Mesh(track(new THREE.CylinderGeometry(0.52, 0.65, 0.7, 8)), darkMetal);
    podium.position.y = 0.36;
    group.add(podium);

    const gavelHead = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.14, 0.45, 16)), titanium);
    gavelHead.rotation.z = Math.PI / 2;
    gavelHead.position.set(0, 0.88, 0);
    const handle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.05, 0.65, 12)), amberGlow);
    handle.position.set(0, 0.88, 0.35);
    handle.rotation.x = Math.PI / 2;
    group.add(gavelHead, handle);

    const orbit = new THREE.Mesh(track(new THREE.TorusGeometry(0.95, 0.035, 10, 48)), cyanGlow);
    orbit.name = 'animatedCore';
    orbit.userData.baseY = 0.92;
    orbit.position.y = 0.92;
    orbit.rotation.x = Math.PI * 0.38;
    group.add(orbit);
    return;
  }

  // Treasure Hunt fallback & bespoke compass beacon
  const compassRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.88, 0.06, 12, 48)), titanium);
  compassRing.rotation.x = Math.PI / 2;
  compassRing.position.y = 0.18;
  group.add(compassRing);

  const needle = new THREE.Mesh(track(new THREE.ConeGeometry(0.24, 1.15, 4)), cyanGlow);
  needle.name = 'animatedCore';
  needle.userData.baseY = 0.92;
  needle.position.y = 0.92;
  group.add(needle);
}
