import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { finishPalettes } from "../data";
import { buildHouseScene, ROOM_VIEWS } from "../three/houseArchitect";

const LIGHTING_PRESETS = {
  morning: {
    label: "Morning",
    bg: "#dcd8cf",
    fog: "#dcd8cf",
    keyColor: "#fff2d8",
    keyInt: 1.55,
    keyPos: [10, 14, -9],
    hemiSky: "#c4d7e8",
    hemiGround: "#7e7262",
    hemiInt: 0.48,
    rimColor: "#c8d9e8",
    rimInt: 0.35,
    envInt: 0.38,
    lampGlow: 0.3,
    exposure: 0.94,
  },
  golden: {
    label: "Golden Hour",
    bg: "#d9c5a9",
    fog: "#d9c5a9",
    keyColor: "#ffb566",
    keyInt: 1.95,
    keyPos: [-13, 6.2, -10],
    hemiSky: "#e6bf96",
    hemiGround: "#5c4d3e",
    hemiInt: 0.42,
    rimColor: "#f0c892",
    rimInt: 0.42,
    envInt: 0.32,
    lampGlow: 1.1,
    exposure: 0.96,
  },
  evening: {
    label: "Evening",
    bg: "#101c24",
    fog: "#101c24",
    keyColor: "#6d8fb4",
    keyInt: 0.45,
    keyPos: [9, 11, -10],
    hemiSky: "#284052",
    hemiGround: "#1e1712",
    hemiInt: 0.3,
    rimColor: "#e8a55a",
    rimInt: 0.35,
    envInt: 0.16,
    lampGlow: 3.4,
    exposure: 0.95,
  },
};

function detectSoftwareGl() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

export function HouseTour3D({
  homeName = "Villa Aurelia",
  preset = "villa",
  initialFinish = "oak-linen",
  initialView = "dollhouse",
  compact = false,
}) {
  const mountRef = useRef(null);
  const [viewMode, setViewMode] = useState(initialView); // dollhouse | walkthrough | floorplan
  const [roomId, setRoomId] = useState("living");
  const [lighting, setLighting] = useState("morning");
  const [finishId, setFinishId] = useState(initialFinish || "oak-linen");
  const [dockOpen, setDockOpen] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  const apiRef = useRef(null);
  const activeRoom = ROOM_VIEWS.find((r) => r.id === roomId) || ROOM_VIEWS[0];

  // Sync finish when home changes
  useEffect(() => {
    if (initialFinish) setFinishId(initialFinish);
  }, [initialFinish]);

  // Sync 3D lighting with global light/night mode toggle
  useEffect(() => {
    const syncFromTheme = () => {
      const t = document.documentElement.getAttribute("data-theme");
      setLighting(t === "dark" ? "evening" : "morning");
    };
    syncFromTheme();
    const obs = new MutationObserver(syncFromTheme);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => obs.disconnect();
  }, []);

  // Mount Three.js renderer once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 540;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const onContextLost = (e) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(LIGHTING_PRESETS.morning.bg);
    scene.fog = new THREE.Fog(LIGHTING_PRESETS.morning.fog, 22, 68);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = LIGHTING_PRESETS.morning.envInt;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 120);
    camera.position.set(-10.5, 9.2, 11.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.8;
    controls.maxDistance = 28;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(-0.6, 0.6, -0.5);
    controls.update();

    // 3-point warm/cool studio architectural rig
    const keyLight = new THREE.DirectionalLight("#fff4df", 2.35);
    keyLight.position.set(10, 14, -9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -14;
    keyLight.shadow.camera.right = 14;
    keyLight.shadow.camera.top = 14;
    keyLight.shadow.camera.bottom = -14;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 42;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight("#cfe2f2", "#9f9482", 1.05);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight("#dbe9f6", 0.75);
    rimLight.position.set(-12, 8, 12);
    scene.add(rimLight);

    // Interior warm fill point lights for evening ambiance
    const livingLight = new THREE.PointLight("#ffbe78", 0.4, 11, 1.5);
    livingLight.position.set(-4.2, 2.5, -2.2);
    scene.add(livingLight);

    const kitchenLight = new THREE.PointLight("#ffcb8e", 0.4, 11, 1.5);
    kitchenLight.position.set(2.4, 2.3, -2.5);
    scene.add(kitchenLight);

    const bedroomLight = new THREE.PointLight("#ffbd78", 0.35, 9, 1.5);
    bedroomLight.position.set(-4.6, 2.1, 3.1);
    scene.add(bedroomLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let built = null;
    let transitioning = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let disposed = false;

    const keys = {};

    function applyVisibility(mode) {
      if (!built) return;
      const showEnclosure = mode === "walkthrough";
      built.ceilingGroup.visible = showEnclosure;
      built.frontWallGroup.visible = showEnclosure;
    }

    function applyLighting(key) {
      const p = LIGHTING_PRESETS[key] || LIGHTING_PRESETS.morning;
      scene.background.set(p.bg);
      scene.fog.color.set(p.fog);
      keyLight.color.set(p.keyColor);
      keyLight.intensity = p.keyInt;
      keyLight.position.set(...p.keyPos);
      hemiLight.color.set(p.hemiSky);
      hemiLight.groundColor.set(p.hemiGround);
      hemiLight.intensity = p.hemiInt;
      rimLight.color.set(p.rimColor);
      rimLight.intensity = p.rimInt;
      scene.environmentIntensity = p.envInt;
      renderer.toneMappingExposure = p.exposure;

      const interiorInt = key === "evening" ? 12.0 : key === "golden" ? 2.6 : 0.35;
      livingLight.intensity = interiorInt;
      kitchenLight.intensity = interiorInt;
      bedroomLight.intensity = interiorInt * 0.9;

      if (built) {
        built.lampMaterials.forEach((m) => {
          m.emissiveIntensity = p.lampGlow;
        });
      }
    }

    function setCameraGoal(mode, rId, instant = false) {
      const room = ROOM_VIEWS.find((r) => r.id === rId) || ROOM_VIEWS[0];
      if (mode === "floorplan") {
        controls.maxPolarAngle = Math.PI * 0.49;
        _targetPos.set(0, 17.5, 0.05);
        _targetLook.set(0, 0, -0.8);
      } else if (mode === "dollhouse") {
        controls.maxPolarAngle = Math.PI * 0.49;
        _targetPos.set(...room.overviewPos);
        _targetLook.set(...room.overviewTarget);
      } else {
        controls.maxPolarAngle = Math.PI * 0.62;
        _targetPos.set(...room.pos);
        _targetLook.set(...room.target);
      }

      if (instant) {
        camera.position.copy(_targetPos);
        controls.target.copy(_targetLook);
        controls.update();
        transitioning = false;
      } else {
        transitioning = true;
      }
      applyVisibility(mode);
      requestRender();
    }

    function rebuildHouse(nextPreset, nextFinishId, currentMode, currentLighting) {
      if (built) {
        scene.remove(built.houseGroup);
        built.dispose();
      }
      const pal =
        finishPalettes.find((f) => f.id === nextFinishId) || finishPalettes[0];
      built = buildHouseScene({
        palette: pal,
        preset: nextPreset,
        maxAniso,
        isSoftwareGl,
      });
      scene.add(built.houseGroup);
      applyVisibility(currentMode);
      applyLighting(currentLighting);
      requestRender();
    }

    function afterDraw(cb) {
      const gl = renderer.getContext();
      if (gl && typeof gl.fenceSync === "function") {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 90);
      }
    }

    function stepMovement(dt) {
      const speed = 3.6 * dt;
      _moveDir.set(0, 0, 0);
      camera.getWorldDirection(_forward);
      _forward.y = 0;
      if (_forward.lengthSq() > 0.0001) _forward.normalize();
      _right.crossVectors(_forward, _up).normalize();

      if (keys.KeyW || keys.ArrowUp) _moveDir.add(_forward);
      if (keys.KeyS || keys.ArrowDown) _moveDir.sub(_forward);
      if (keys.KeyD || keys.ArrowRight) _moveDir.add(_right);
      if (keys.KeyA || keys.ArrowLeft) _moveDir.sub(_right);

      if (_moveDir.lengthSq() > 0) {
        transitioning = false;
        _moveDir.normalize().multiplyScalar(speed);
        camera.position.add(_moveDir);
        controls.target.add(_moveDir);
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -12, 12);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -12, 12);
        return true;
      }
      return false;
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        renderDirty = false;

        let needsMore = stepMovement(dt);

        if (transitioning) {
          const lambda = 6.2;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, lambda, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, lambda, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, lambda, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, lambda, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, lambda, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, lambda, dt);

          const dist =
            camera.position.distanceTo(_targetPos) +
            controls.target.distanceTo(_targetLook);
          if (dist < 0.03) {
            camera.position.copy(_targetPos);
            controls.target.copy(_targetLook);
            transitioning = false;
          } else {
            needsMore = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (disposed) return;
          if (renderDirty || needsMore) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener("start", () => {
      transitioning = false;
    });
    controls.addEventListener("change", () => {
      if (!transitioning) requestRender();
    });

    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "h" || e.key === "H") {
        setDockOpen((prev) => !prev);
        return;
      }
      if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
        keys[e.code] = true;
        requestRender();
      }
    };
    const onKeyUp = (e) => {
      keys[e.code] = false;
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    const onResize = () => {
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // Initial scene build
    rebuildHouse(preset, initialFinish, initialView, "morning");
    setCameraGoal(initialView, "living", true);
    if (!isSoftwareGl) renderer.compile(scene, camera);

    apiRef.current = {
      rebuildHouse,
      setCameraGoal,
      applyLighting,
      requestRender,
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      controls.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);
      if (built) built.dispose();
      scene.environment?.dispose?.();
      renderer.dispose();
      apiRef.current = null;
    };
  }, []);

  // Update house geometry / materials when preset or finish changes
  useEffect(() => {
    apiRef.current?.rebuildHouse(preset, finishId, viewMode, lighting);
  }, [preset, finishId]);

  // Update lighting
  useEffect(() => {
    apiRef.current?.applyLighting(lighting);
    apiRef.current?.requestRender();
  }, [lighting]);

  // Update camera when viewMode or room changes (snap immediately on software WebGL for crisp UX)
  useEffect(() => {
    const isSw = detectSoftwareGl();
    apiRef.current?.setCameraGoal(viewMode, roomId, isSw);
  }, [viewMode, roomId]);

  if (contextLost) {
    return (
      <div className="tour-fallback" role="alert">
        <h3>3D view paused</h3>
        <p>
          WebGL could not initialize in this browser tab. Reload the page to
          re-open the interactive walkthrough of {homeName}.
        </p>
      </div>
    );
  }

  return (
    <div
      className={"tour3d-shell " + (compact ? "tour3d-compact" : "")}
      data-testid="tour-3d-canvas"
      data-view-mode={viewMode}
      data-room={roomId}
      data-lighting={lighting}
      data-finish={finishId}
    >
      <div className="tour3d-canvas" ref={mountRef} />

      {/* Minimal top-left room caption — zero backdrop-filter over WebGL */}
      <div className="tour3d-caption" aria-live="polite">
        <span className="label">{homeName} · {activeRoom.title}</span>
        <p>{activeRoom.note}</p>
      </div>

      {/* Collapsible unified bottom control dock */}
      <div className={"tour3d-dock-wrap " + (dockOpen ? "open" : "closed")}>
        <button
          type="button"
          className="tour3d-toggle label"
          aria-expanded={dockOpen}
          onClick={() => setDockOpen((v) => !v)}
        >
          {dockOpen ? "▾ Hide controls" : "▴ Show controls"}
        </button>

        <div className="tour3d-dock" role="region" aria-label="3D house exploration controls">
          <div className="tour3d-group" role="group" aria-label="Rooms">
            {ROOM_VIEWS.map((r) => (
              <button
                key={r.id}
                type="button"
                className={roomId === r.id ? "active" : ""}
                aria-pressed={roomId === r.id}
                onClick={() => setRoomId(r.id)}
              >
                {r.label}
              </button>
            ))}
          </div>

          <span className="tour3d-sep" aria-hidden="true" />

          <div className="tour3d-group" role="group" aria-label="Camera mode">
            {[
              ["dollhouse", "Dollhouse"],
              ["walkthrough", "Inside"],
              ["floorplan", "Floorplan"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={viewMode === id ? "active" : ""}
                aria-pressed={viewMode === id}
                onClick={() => setViewMode(id)}
              >
                {label}
              </button>
            ))}
          </div>

          <span className="tour3d-sep" aria-hidden="true" />

          <div className="tour3d-group" role="group" aria-label="Lighting">
            {Object.entries(LIGHTING_PRESETS).map(([id, p]) => (
              <button
                key={id}
                type="button"
                className={lighting === id ? "active" : ""}
                aria-pressed={lighting === id}
                onClick={() => setLighting(id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <span className="tour3d-sep" aria-hidden="true" />

          <div className="tour3d-group" role="group" aria-label="Interior finish">
            {finishPalettes.map((f) => (
              <button
                key={f.id}
                type="button"
                className={finishId === f.id ? "active" : ""}
                aria-pressed={finishId === f.id}
                onClick={() => setFinishId(f.id)}
              >
                {f.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
