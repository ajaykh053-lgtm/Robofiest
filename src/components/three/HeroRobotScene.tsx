import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { ChevronDown, ChevronUp, Cpu, Eye, Layers, RotateCcw } from 'lucide-react';

type HeroInspectionMode = 'orbit' | 'exploded' | 'sensor';

const HERO_FALLBACK_IMG = '/src/assets/images/hero_robotics_arena_1796807407701.jpg';

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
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

export function HeroRobotScene() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<HeroInspectionMode>('orbit');
  const [mode, setMode] = useState<HeroInspectionMode>('orbit');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const resetTriggerRef = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || prefersReducedMotion) return;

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
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => setWebglFailed(false);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 600;
    const height = container.clientHeight || 480;
    renderer.setSize(width, height);
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x090c14, 0.045);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(4.6, 3.1, 5.2);

    const controls = new OrbitControls(camera, canvas);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minPolarAngle = Math.PI * 0.22;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.target.set(0, 0.95, 0);
    controls.update();

    // 3-point studio lighting + optional RectAreaLight
    const hemi = new THREE.HemisphereLight(0x94d2ff, 0x0f172a, 0.65);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
    keyLight.position.set(5, 8, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    const d = 4;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x06b6d4, 2.0);
    rimLight.position.set(-5, 4, -5);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0x38bdf8, 3.2, 4, 1.8);
      softbox.position.set(0, 5.2, 2.4);
      softbox.lookAt(0, 1, 0);
      scene.add(softbox);
    }

    // Ground turntable & contact shadow disc
    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    const arenaGroup = new THREE.Group();
    scene.add(arenaGroup);

    const darkGraphiteMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x111827,
        roughness: 0.72,
        metalness: 0.35,
      })
    );
    const brushedTitaniumMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xb8c4d4,
        metalness: 0.92,
        roughness: 0.22,
        anisotropy: 0.75,
        clearcoat: 0.2,
      })
    );
    const anodizedNavyMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x172033,
        metalness: 0.7,
        roughness: 0.38,
      })
    );
    const rubberTireMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0b0e14,
        metalness: 0.08,
        roughness: 0.88,
      })
    );
    const cyanEmissiveMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x06b6d4,
        emissive: 0x0891b2,
        emissiveIntensity: 1.5,
        roughness: 0.2,
        metalness: 0.3,
      })
    );
    const amberAccentMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 1.1,
        roughness: 0.25,
        metalness: 0.4,
      })
    );
    const sensorGlassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x67e8f9,
        metalness: 0.05,
        roughness: 0.08,
        transmission: isSoftwareGl ? 0 : 0.88,
        transparent: true,
        opacity: isSoftwareGl ? 0.45 : 1,
        ior: 1.6,
        thickness: 0.4,
        depthWrite: false,
      })
    );

    // Base Arena Plinth
    const plinthGeo = track(new THREE.CylinderGeometry(2.65, 2.85, 0.16, 48));
    const plinth = new THREE.Mesh(plinthGeo, darkGraphiteMat);
    plinth.position.y = -0.08;
    plinth.receiveShadow = true;
    arenaGroup.add(plinth);

    const ringGeo = track(new THREE.RingGeometry(2.42, 2.48, 64));
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.55,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const arenaRing = new THREE.Mesh(ringGeo, ringMat);
    arenaRing.position.y = 0.02;
    arenaGroup.add(arenaRing);

    const gridHelper = new THREE.GridHelper(6.2, 16, 0x1e293b, 0x0f172a);
    gridHelper.position.y = -0.15;
    arenaGroup.add(gridHelper);

    // Composite Robot Assembly (grounded at y=0)
    const robotRoot = new THREE.Group();
    scene.add(robotRoot);

    // 1. Lower Chassis (Extruded beveled frame)
    const hullShape = new THREE.Shape();
    hullShape.moveTo(-1.15, -0.78);
    hullShape.lineTo(1.15, -0.78);
    hullShape.lineTo(1.38, -0.45);
    hullShape.lineTo(1.38, 0.45);
    hullShape.lineTo(1.15, 0.78);
    hullShape.lineTo(-1.15, 0.78);
    hullShape.lineTo(-1.38, 0.45);
    hullShape.lineTo(-1.38, -0.45);
    hullShape.closePath();

    const hullGeo = track(
      new THREE.ExtrudeGeometry(hullShape, {
        depth: 0.34,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.05,
        bevelSegments: 3,
      })
    );
    hullGeo.rotateX(Math.PI / 2);
    const chassis = new THREE.Mesh(hullGeo, anodizedNavyMat);
    chassis.position.y = 0.62;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    robotRoot.add(chassis);

    // 2. Front Wedge / Bumper Blade
    const wedgeGeo = track(new THREE.BoxGeometry(0.32, 0.22, 1.45));
    const frontWedge = new THREE.Mesh(wedgeGeo, brushedTitaniumMat);
    frontWedge.position.set(1.42, 0.26, 0);
    frontWedge.rotation.z = -0.35;
    frontWedge.castShadow = true;
    robotRoot.add(frontWedge);

    // 3. 4 Articulated Wheels & Titanium Hubs
    const wheelGroup = new THREE.Group();
    robotRoot.add(wheelGroup);
    const tireGeo = track(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 28));
    tireGeo.rotateX(Math.PI / 2);
    const hubGeo = track(new THREE.CylinderGeometry(0.21, 0.21, 0.3, 18));
    hubGeo.rotateX(Math.PI / 2);
    const wheelPositions: [number, number, number][] = [
      [-0.9, 0.38, 0.96],
      [0.9, 0.38, 0.96],
      [-0.9, 0.38, -0.96],
      [0.9, 0.38, -0.96],
    ];
    const wheelMeshes: THREE.Group[] = [];
    for (const [wx, wy, wz] of wheelPositions) {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      const tire = new THREE.Mesh(tireGeo, rubberTireMat);
      tire.castShadow = true;
      const hub = new THREE.Mesh(hubGeo, brushedTitaniumMat);
      wg.add(tire, hub);
      wheelGroup.add(wg);
      wheelMeshes.push(wg);
    }

    // 4. Upper Deck Armor Plate (separates in exploded view)
    const upperDeckGroup = new THREE.Group();
    robotRoot.add(upperDeckGroup);

    const deckGeo = track(new THREE.BoxGeometry(1.9, 0.14, 1.15));
    const deckMesh = new THREE.Mesh(deckGeo, brushedTitaniumMat);
    deckMesh.position.y = 0.78;
    deckMesh.castShadow = true;
    upperDeckGroup.add(deckMesh);

    const sideStripGeo = track(new THREE.BoxGeometry(1.65, 0.04, 0.05));
    const stripL = new THREE.Mesh(sideStripGeo, cyanEmissiveMat);
    stripL.position.set(0, 0.78, 0.59);
    const stripR = new THREE.Mesh(sideStripGeo, cyanEmissiveMat);
    stripR.position.set(0, 0.78, -0.59);
    upperDeckGroup.add(stripL, stripR);

    // 5. Rotating Sensor & LIDAR Turret Assembly
    const turretGroup = new THREE.Group();
    turretGroup.position.set(-0.35, 0.85, 0);
    robotRoot.add(turretGroup);

    const turretNeckGeo = track(new THREE.CylinderGeometry(0.36, 0.44, 0.24, 24));
    const turretNeck = new THREE.Mesh(turretNeckGeo, darkGraphiteMat);
    turretNeck.position.y = 0.12;
    turretGroup.add(turretNeck);

    const domeGeo = track(new THREE.SphereGeometry(0.28, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55));
    const dome = new THREE.Mesh(domeGeo, sensorGlassMat);
    dome.position.y = 0.24;
    dome.renderOrder = 5;
    turretGroup.add(dome);

    const coreBeaconGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 16));
    const coreBeacon = new THREE.Mesh(coreBeaconGeo, cyanEmissiveMat);
    coreBeacon.position.y = 0.31;
    turretGroup.add(coreBeacon);

    // 6. Articulated Robotic Arm (Base + Shoulder + Elbow + Gripper)
    const armAssembly = new THREE.Group();
    armAssembly.position.set(0.45, 0.85, 0);
    robotRoot.add(armAssembly);

    const armBaseGeo = track(new THREE.CylinderGeometry(0.26, 0.32, 0.22, 20));
    const armBase = new THREE.Mesh(armBaseGeo, darkGraphiteMat);
    armBase.position.y = 0.11;
    armAssembly.add(armBase);

    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(0, 0.24, 0);
    armAssembly.add(shoulderPivot);

    const lowerArmGeo = track(new THREE.BoxGeometry(0.18, 0.85, 0.18));
    const lowerArm = new THREE.Mesh(lowerArmGeo, brushedTitaniumMat);
    lowerArm.position.y = 0.42;
    lowerArm.castShadow = true;
    shoulderPivot.add(lowerArm);

    const jointRingGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 20));
    jointRingGeo.rotateX(Math.PI / 2);
    const shoulderJoint = new THREE.Mesh(jointRingGeo, amberAccentMat);
    shoulderPivot.add(shoulderJoint);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, 0.82, 0);
    shoulderPivot.add(elbowPivot);

    const elbowJoint = new THREE.Mesh(jointRingGeo, cyanEmissiveMat);
    elbowPivot.add(elbowJoint);

    const foreArmGeo = track(new THREE.BoxGeometry(0.14, 0.72, 0.14));
    const foreArm = new THREE.Mesh(foreArmGeo, anodizedNavyMat);
    foreArm.position.y = 0.36;
    foreArm.castShadow = true;
    elbowPivot.add(foreArm);

    const gripperHead = new THREE.Group();
    gripperHead.position.set(0, 0.74, 0);
    elbowPivot.add(gripperHead);

    const clawGeo = track(new THREE.BoxGeometry(0.05, 0.22, 0.08));
    const clawL = new THREE.Mesh(clawGeo, brushedTitaniumMat);
    clawL.position.set(0.08, 0.1, 0);
    clawL.rotation.z = -0.2;
    const clawR = new THREE.Mesh(clawGeo, brushedTitaniumMat);
    clawR.position.set(-0.08, 0.1, 0);
    clawR.rotation.z = 0.2;
    gripperHead.add(clawL, clawR);

    // 7. Instanced perimeter bolts on plinth (>20 identical repeated items -> InstancedMesh)
    const boltGeo = track(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 8));
    const boltCount = 24;
    const bolts = new THREE.InstancedMesh(boltGeo, brushedTitaniumMat, boltCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < boltCount; i++) {
      const a = (i / boltCount) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 2.58, 0.015, Math.sin(a) * 2.58);
      dummy.updateMatrix();
      bolts.setMatrixAt(i, dummy.matrix);
    }
    bolts.instanceMatrix.needsUpdate = true;
    bolts.computeBoundingSphere();
    arenaGroup.add(bolts);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let userInteracting = false;
    const onControlStart = () => {
      userInteracting = true;
    };
    const onControlEnd = () => {
      userInteracting = false;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    let pointerTiltX = 0;
    let pointerTiltY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointerTiltX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.22;
      pointerTiltY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.14;
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    const _camTargetPos = new THREE.Vector3(4.6, 3.1, 5.2);

    let explodeFactor = 0;
    let lastResetCount = resetTriggerRef.current;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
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
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      const activeMode = modeRef.current;
      const targetExplode = activeMode === 'exploded' ? 1 : 0;
      explodeFactor = THREE.MathUtils.damp(explodeFactor, targetExplode, 5, dt);

      // Exploded mechanical layer offsets
      upperDeckGroup.position.y = explodeFactor * 0.52;
      turretGroup.position.y = 0.85 + explodeFactor * 0.95;
      armAssembly.position.y = 0.85 + explodeFactor * 0.65;
      frontWedge.position.x = 1.42 + explodeFactor * 0.45;
      for (let i = 0; i < wheelMeshes.length; i++) {
        const sign = wheelPositions[i][2] > 0 ? 1 : -1;
        wheelMeshes[i].position.z = wheelPositions[i][2] + sign * explodeFactor * 0.36;
      }

      // Articulated robotic kinematics
      turretGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.55;
      shoulderPivot.rotation.z = -0.32 + Math.sin(elapsed * 0.9) * 0.18;
      elbowPivot.rotation.z = 1.05 + Math.cos(elapsed * 0.9) * 0.24;
      gripperHead.rotation.y = elapsed * 0.8;

      if (!userInteracting) {
        robotRoot.rotation.y =
          THREE.MathUtils.damp(robotRoot.rotation.y, Math.sin(elapsed * 0.28) * 0.35 + pointerTiltX, 3, dt);
        robotRoot.rotation.x = THREE.MathUtils.damp(robotRoot.rotation.x, pointerTiltY * 0.4, 3, dt);

        if (lastResetCount !== resetTriggerRef.current) {
          lastResetCount = resetTriggerRef.current;
          _camTargetPos.set(4.6, 3.1, 5.2);
          camera.position.copy(_camTargetPos);
          controls.target.set(0, 0.95, 0);
        } else if (activeMode === 'sensor') {
          _camTargetPos.set(-2.3, 2.35, 2.7);
          camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.5 * dt));
        } else if (activeMode === 'exploded') {
          _camTargetPos.set(4.9, 3.65, 5.5);
          camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.5 * dt));
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    frameId = requestAnimationFrame(tick);

    const onResize = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || 600;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      container.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      disposables.forEach((dItem) => dItem.dispose());
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
      renderer.dispose();
    };
  }, [prefersReducedMotion]);

  return (
    <div className="relative h-[420px] sm:h-[480px] lg:h-[540px] w-full overflow-hidden rounded-2xl border border-slate-300/60 dark:border-white/10 bg-[#0C1018]">
      {webglFailed || prefersReducedMotion ? (
        <div className="relative h-full w-full">
          <img
            src={HERO_FALLBACK_IMG}
            alt="ROBOFIESTA'26 Autonomous Robotics Command Platform"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080A0F]/80 via-transparent to-transparent" />
        </div>
      ) : (
        <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      )}

      {/* Subtle top-left orientation caption */}
      <div className="pointer-events-none absolute top-4 left-4 flex items-center gap-2 text-xs text-slate-300 font-mono">
        <span>Drag to orbit chassis</span>
        <span aria-hidden="true">·</span>
        <span>RF-26 Prototype Rig</span>
      </div>

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      {!webglFailed && !prefersReducedMotion && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[94%]">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="mb-1.5 inline-flex items-center gap-1.5 rounded-md bg-[#0E131D]/95 border border-white/10 px-3 py-1 text-xs font-medium text-slate-200 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Show 3D Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Hide Controls</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl bg-[#0B0F17]/95 border border-white/12 p-1.5 shadow-xl">
              <button
                type="button"
                onClick={() => setMode('orbit')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'orbit'
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Command Orbit</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('exploded')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'exploded'
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Exploded Assembly</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('sensor')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'sensor'
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Cpu className="h-3.5 w-3.5" />
                <span>Sensor Core</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('orbit');
                  resetTriggerRef.current += 1;
                }}
                aria-label="Reset camera view"
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
