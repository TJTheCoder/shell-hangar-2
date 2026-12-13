"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { Box, LoaderCircle, Rotate3D } from "lucide-react";
import { STRUCTURES, type StructureId } from "@/lib/shell";
import type { StructureState } from "@/lib/structure";

type CameraView = "three-quarter" | "front" | "rear" | "left" | "right" | "top";
type MeshRecord = { mesh: THREE.Mesh; structure: StructureId; finish: string; material: THREE.MeshStandardMaterial };
type ViewerRuntime = { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.OrthographicCamera; model: THREE.Group | null; meshes: MeshRecord[]; target: THREE.Vector3; theta: number; phi: number; zoom: number; render: () => void };

const FINISHES: Record<string, { color: string; metalness: number; roughness: number; emissive?: string }> = {
  steel: { color: "#343a39", metalness: 0.82, roughness: 0.38 },
  edge: { color: "#a9aaa2", metalness: 0.68, roughness: 0.42 },
  brass: { color: "#8d7148", metalness: 0.78, roughness: 0.3 },
  corelight: { color: "#c3a16a", metalness: 0.54, roughness: 0.25, emissive: "#302214" },
};

function cameraAngles(view: CameraView): [number, number] {
  const angles: Record<CameraView, [number, number]> = {
    "three-quarter": [0.76, 1.12], front: [0, Math.PI / 2], rear: [Math.PI, Math.PI / 2],
    left: [-Math.PI / 2, Math.PI / 2], right: [Math.PI / 2, Math.PI / 2], top: [0, 0.06],
  };
  return angles[view];
}

function structureFor(name: string): StructureId | null {
  const match = name.toLowerCase().match(/^structure_(hull|left_arm|right_arm|back|legs|disk|core)_/);
  return (match?.[1] as StructureId | undefined) ?? null;
}

export function Shell3DViewer({ selected, onSelect, structural, coreExposed, onFallback }: {
  selected: StructureId;
  onSelect: (id: StructureId) => void;
  structural: StructureState | null;
  coreExposed: boolean;
  onFallback: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runtimeRef = useRef<ViewerRuntime | null>(null);
  const fallbackRef = useRef(onFallback);
  const [view, setView] = useState<CameraView>("three-quarter");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("Loading the Foundry Shell…");
  useEffect(() => { fallbackRef.current = onFallback; }, [onFallback]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let runtime: ViewerRuntime;
    try {
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.04;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#101416");
      const camera = new THREE.OrthographicCamera(-5, 5, 4, -4, 0.01, 200);
      const target = new THREE.Vector3(0, 0.05, 0);
      camera.position.set(7, 5, 8);
      camera.lookAt(target);
      scene.add(new THREE.HemisphereLight(0xb9c6cf, 0x161a1c, 1.8));
      const key = new THREE.DirectionalLight(0xf0e8d5, 2.9); key.position.set(5, 8, 7); scene.add(key);
      const rim = new THREE.DirectionalLight(0x879aa1, 1.35); rim.position.set(-6, 3, -5); scene.add(rim);
      const grid = new THREE.GridHelper(18, 36, 0x5a574e, 0x34393a); grid.position.y = -3.02;
      const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material];
      for (const material of gridMaterials) { material.transparent = true; material.opacity = 0.22; }
      scene.add(grid);
      runtime = { renderer, scene, camera, model: null, meshes: [], target, theta: 0.76, phi: 1.12, zoom: 1, render: () => renderer.render(scene, camera) };
      runtimeRef.current = runtime;
      const resize = new ResizeObserver(() => {
        const width = canvas.clientWidth, height = canvas.clientHeight;
        if (!width || !height) return;
        const aspect = width / height, size = 3.6;
        camera.left = -size * aspect; camera.right = size * aspect; camera.top = size; camera.bottom = -size;
        camera.updateProjectionMatrix(); renderer.setSize(width, height, false); runtime.render();
      });
      resize.observe(canvas);
      const rotate = (event: PointerEvent) => {
        if (!(event.buttons & 1)) return;
        runtime.theta -= event.movementX * 0.008;
        runtime.phi = THREE.MathUtils.clamp(runtime.phi + event.movementY * 0.008, 0.08, Math.PI - 0.08);
        setCamera(runtime); runtime.render();
      };
      const zoom = (event: WheelEvent) => { event.preventDefault(); runtime.zoom = THREE.MathUtils.clamp(runtime.zoom * (event.deltaY > 0 ? 0.92 : 1.08), 0.62, 2.4); setCamera(runtime); runtime.render(); };
      const down = (event: PointerEvent) => canvas.setPointerCapture?.(event.pointerId);
      canvas.addEventListener("pointermove", rotate); canvas.addEventListener("wheel", zoom, { passive: false }); canvas.addEventListener("pointerdown", down);
      runtime.render();

      void new OBJLoader().loadAsync("/models/arcane-foundry-shell.obj").then((model) => {
        if (cancelled) { model.traverse((object) => { if (object instanceof THREE.Mesh) object.geometry.dispose(); }); return; }
        const materialCache = new Map<string, THREE.MeshStandardMaterial>();
        model.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          const sourceName = object.name || object.parent?.name || "";
          const structure = structureFor(sourceName);
          if (!structure) { object.visible = false; return; }
          const finish = sourceName.split("_").at(-1) ?? "steel";
          const spec = FINISHES[finish] ?? FINISHES.steel;
          let material = materialCache.get(finish);
          if (!material) {
            material = new THREE.MeshStandardMaterial({ color: spec.color, metalness: spec.metalness, roughness: spec.roughness, emissive: spec.emissive ?? "#101214", side: THREE.DoubleSide });
            materialCache.set(finish, material);
          }
          object.material = material;
          object.userData.structureId = structure;
          runtime.meshes.push({ mesh: object, structure, finish, material });
        });
        model.scale.setScalar(1.13);
        model.position.y = 0.43;
        runtime.model = model; runtime.scene.add(model);
        setCamera(runtime); runtime.render();
        setLoading(false); setMessage("Original Foundry Shell · select a structure or drag to inspect.");
      }).catch(() => {
        if (cancelled) return;
        setLoading(false); setMessage("The 3D view is unavailable here. Opening the vector schematic instead.");
        fallbackRef.current();
      });

      return () => {
        cancelled = true; resize.disconnect(); canvas.removeEventListener("pointermove", rotate); canvas.removeEventListener("wheel", zoom); canvas.removeEventListener("pointerdown", down);
        disposeModel(runtime); renderer.dispose(); runtimeRef.current = null;
      };
    } catch {
      queueMicrotask(() => fallbackRef.current());
    }
  }, []);

  useEffect(() => { const runtime = runtimeRef.current; if (!runtime) return; const [theta, phi] = cameraAngles(view); runtime.theta = theta; runtime.phi = phi; runtime.zoom = 1; setCamera(runtime); runtime.render(); }, [view]);
  useEffect(() => {
    const runtime = runtimeRef.current; if (!runtime) return;
    syncViewerDisplay(runtime, selected, structural, coreExposed);
  }, [selected, structural, coreExposed]);

  const selectMesh = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const runtime = runtimeRef.current; const canvas = canvasRef.current;
    if (!runtime?.model || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const point = new THREE.Vector2(((event.clientX-rect.left)/rect.width)*2-1, -((event.clientY-rect.top)/rect.height)*2+1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(point, runtime.camera);
    const hit = ray.intersectObject(runtime.model, true).find((item) => item.object.userData.structureId);
    if (hit) onSelect(hit.object.userData.structureId as StructureId);
  };

  return <div className="lailah-inspector">
    <header className="lailah-toolbar">
      <div className="lailah-model-label"><Box size={14}/><span>Foundry Shell / {loading ? "Loading" : "Ready"}</span></div>
      <div className="lailah-camera-views" role="group" aria-label="Camera view">
        {(["three-quarter", "front", "rear", "left", "right", "top"] as CameraView[]).map((preset) => <button key={preset} type="button" aria-pressed={view === preset} onClick={() => setView(preset)}>{preset === "three-quarter" ? "3/4" : preset[0].toUpperCase() + preset.slice(1)}</button>)}
      </div>
      <button className="lailah-reset" type="button" onClick={() => setView("three-quarter")}><Rotate3D size={14}/> Reset</button>
    </header>
    <div className="lailah-canvas-wrap"><canvas ref={canvasRef} onClick={selectMesh} aria-label="Interactive 3D Shell schematic; drag to rotate and use the scroll wheel to zoom"/>{loading && <div className="lailah-loading"><LoaderCircle size={16} className="spin"/><span>Loading the Shell schematic…</span></div>}<div className="lailah-watermark"><Box size={13}/> ARCANE FOUNDRY / ORIGINAL GEOMETRY</div></div>
    <div className="lailah-structure-picks" aria-label="Shell structure selection">{STRUCTURES.map((part) => {
      const state = structural?.structures[part.id];
      const destroyed = (state?.ahp ?? 1) <= 0;
      const failing = !destroyed && Boolean(state && state.ahp * 2 <= state.maxAHP);
      return <button key={part.id} type="button" aria-pressed={selected === part.id} onClick={() => onSelect(part.id)} className={`${selected === part.id ? "active" : ""} ${destroyed ? "destroyed" : failing ? "failing" : ""} ${part.id === "core" && coreExposed ? "exposed" : ""}`}>{part.name}</button>;
    })}</div>
    <p className="lailah-status" aria-live="polite">{message}</p>
  </div>;
}

function setCamera(runtime: ViewerRuntime) {
  runtime.camera.position.setFromSphericalCoords(12, runtime.phi, runtime.theta).add(runtime.target);
  runtime.camera.lookAt(runtime.target);
  runtime.camera.zoom = runtime.zoom;
  runtime.camera.updateProjectionMatrix();
}

function syncViewerDisplay(runtime: ViewerRuntime, selected: StructureId, structural: StructureState | null, coreExposed: boolean) {
  for (const record of runtime.meshes) {
    const state = structural?.structures[record.structure];
    const destroyed = (state?.ahp ?? 1) <= 0;
    const failing = !destroyed && state !== undefined && state.ahp * 2 <= state.maxAHP;
    const isSelected = record.structure === selected;
    record.material.color.set(destroyed ? "#4a2523" : failing ? "#69553d" : record.finish === "edge" ? "#a9aaa2" : record.finish === "brass" ? "#8d7148" : record.finish === "corelight" ? "#c3a16a" : "#343a39");
    record.material.emissive.set(destroyed ? "#802b27" : failing ? "#3d2418" : isSelected ? "#977745" : record.finish === "corelight" && coreExposed ? "#8a632e" : record.finish === "corelight" ? "#302214" : "#101214");
    record.material.emissiveIntensity = destroyed ? 0.75 : failing ? 0.45 : isSelected ? 0.52 : record.finish === "corelight" && coreExposed ? 0.8 : 0.1;
    record.material.transparent = destroyed;
    record.material.opacity = destroyed ? 0.46 : 1;
    record.material.needsUpdate = true;
  }
  runtime.render();
}

function disposeModel(runtime: ViewerRuntime) {
  if (!runtime.model) return;
  runtime.scene.remove(runtime.model);
  const geometries = new Set<THREE.BufferGeometry>();
  for (const record of runtime.meshes) geometries.add(record.mesh.geometry);
  for (const geometry of geometries) geometry.dispose();
  const materials = new Set(runtime.meshes.map((record) => record.material));
  for (const material of materials) material.dispose();
  runtime.model = null; runtime.meshes = [];
}
