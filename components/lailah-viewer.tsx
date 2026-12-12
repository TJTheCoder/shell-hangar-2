"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Box, Rotate3D, Upload } from "lucide-react";
import { STRUCTURES, type StructureId } from "@/lib/shell";
import type { StructureState } from "@/lib/structure";

type CameraView = "three-quarter" | "front" | "rear" | "left" | "right" | "top";
type MeshRecord = { mesh: THREE.Mesh; structure: StructureId; original: THREE.Material | THREE.Material[]; baseColor: THREE.Color };
type ViewerRuntime = { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.OrthographicCamera; model: THREE.Group | null; meshes: MeshRecord[]; core: THREE.Mesh | null; target: THREE.Vector3; theta: number; phi: number; zoom: number; render: () => void };

const boneStructure = (name: string): StructureId | null => {
  if (/head/i.test(name)) return "disk";
  if (/back|sky|wing|slmt|swng|tire/i.test(name)) return "back";
  if (/shol|arm|elb|hand|inde|litt|midd|ring|thmb/i.test(name)) return /_L\b/i.test(name) ? "left_arm" : /_R\b/i.test(name) ? "right_arm" : null;
  if (/tg_|leg|foot|heel|toe/i.test(name)) return "legs";
  if (/hip|sp[A-F]|chst|seat|dark/i.test(name)) return "hull";
  return null;
};

function classifyMesh(mesh: THREE.Mesh): StructureId {
  const totals: Partial<Record<StructureId, number>> = {};
  const skinned = mesh as THREE.SkinnedMesh;
  const indices = mesh.geometry.getAttribute("skinIndex");
  const weights = mesh.geometry.getAttribute("skinWeight");
  if (skinned.isSkinnedMesh && skinned.skeleton && indices && weights) {
    for (let vertex = 0; vertex < indices.count; vertex++) {
      for (let slot = 0; slot < 4; slot++) {
        const structure = boneStructure(skinned.skeleton.bones[Math.round(indices.getComponent(vertex, slot))]?.name ?? "");
        if (structure) totals[structure] = (totals[structure] ?? 0) + weights.getComponent(vertex, slot);
      }
    }
  }
  const dominant = Object.entries(totals).sort((a, b) => b[1] - a[1])[0]?.[0] as StructureId | undefined;
  if (dominant) return dominant;
  mesh.geometry.computeBoundingBox();
  const center = mesh.geometry.boundingBox?.getCenter(new THREE.Vector3()) ?? new THREE.Vector3();
  if (center.y < -0.45) return "legs";
  if (center.y > 0.65) return "disk";
  if (center.x < -0.35) return "left_arm";
  if (center.x > 0.35) return "right_arm";
  return "hull";
}

function cameraAngles(view: CameraView): [number, number] {
  const angles: Record<CameraView, [number, number]> = {
    "three-quarter": [0.76, 1.05], front: [0, Math.PI / 2], rear: [Math.PI, Math.PI / 2],
    left: [-Math.PI / 2, Math.PI / 2], right: [Math.PI / 2, Math.PI / 2], top: [0, 0.06],
  };
  return angles[view];
}

export function LailahViewer({ selected, onSelect, structural }: { selected: StructureId; onSelect: (id: StructureId) => void; structural: StructureState | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const runtimeRef = useRef<ViewerRuntime | null>(null);
  const [fileName, setFileName] = useState("");
  const [message, setMessage] = useState("Load a compatible GLB from this device. The file is read locally and is never uploaded.");
  const [view, setView] = useState<CameraView>("three-quarter");
  const [hideWeapons, setHideWeapons] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let runtime: ViewerRuntime;
    try {
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#101416");
      const camera = new THREE.OrthographicCamera(-5, 5, 4, -4, 0.01, 200);
      const target = new THREE.Vector3(0, 0, 0);
      camera.position.set(7, 5, 8);
      camera.lookAt(target);
      scene.add(new THREE.HemisphereLight(0xb9c6cf, 0x161a1c, 2.1));
      const key = new THREE.DirectionalLight(0xf0e8d5, 3.2); key.position.set(5, 8, 7); scene.add(key);
      const rim = new THREE.DirectionalLight(0x8aa2b2, 1.6); rim.position.set(-6, 3, -5); scene.add(rim);
      const grid = new THREE.GridHelper(18, 36, 0x5a574e, 0x34393a); grid.position.y = -2.1;
      const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material];
      for (const material of gridMaterials) { material.transparent = true; material.opacity = 0.23; }
      scene.add(grid);
      runtime = { renderer, scene, camera, model: null, meshes: [], core: null, target, theta: 0.76, phi: 1.05, zoom: 1, render: () => renderer.render(scene, camera) };
      runtimeRef.current = runtime;
      const resize = new ResizeObserver(() => {
        const width = canvas.clientWidth, height = canvas.clientHeight;
        if (!width || !height) return;
        const aspect = width / height; const size = 4.6;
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
      canvas.addEventListener("pointermove", rotate); canvas.addEventListener("wheel", zoom, { passive: false });
      const down = (event: PointerEvent) => canvas.setPointerCapture?.(event.pointerId); canvas.addEventListener("pointerdown", down);
      runtime.render();
      return () => { resize.disconnect(); canvas.removeEventListener("pointermove", rotate); canvas.removeEventListener("wheel", zoom); canvas.removeEventListener("pointerdown", down); disposeModel(runtime); renderer.dispose(); runtimeRef.current = null; };
    } catch {
      queueMicrotask(() => setMessage("This browser could not initialize WebGL. The construct and Faces schematics remain available."));
      return;
    }
  }, []);

  useEffect(() => { const runtime = runtimeRef.current; if (!runtime) return; const [theta, phi] = cameraAngles(view); runtime.theta = theta; runtime.phi = phi; runtime.zoom = 1; setCamera(runtime); runtime.render(); }, [view]);
  useEffect(() => {
    const runtime = runtimeRef.current; if (!runtime) return;
    syncStructureDisplay(runtime, selected, structural, hideWeapons);
  }, [selected, structural, hideWeapons]);

  const loadFile = async (file?: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".glb")) { setMessage("Choose a binary .glb model. External .gltf dependencies are not supported."); return; }
    setMessage("Reading the local model…");
    try {
      const buffer = await file.arrayBuffer();
      const gltf = await new GLTFLoader().parseAsync(buffer, "");
      const runtime = runtimeRef.current;
      if (!runtime) return;
      disposeModel(runtime);
      const model = gltf.scene;
      model.updateMatrixWorld(true);
      const initialBounds = getSkinnedBounds(model);
      const center = initialBounds.getCenter(new THREE.Vector3());
      const extent = initialBounds.getSize(new THREE.Vector3());
      const scale = 5.2 / Math.max(extent.x, extent.y, extent.z, 0.001);
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
      model.updateMatrixWorld(true);
      model.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        const source = Array.isArray(object.material) ? object.material[0] : object.material;
        const sourceName = object.name || source?.name || "";
        const structure = classifyMesh(object);
        const material = new THREE.MeshStandardMaterial({ color: "#aab1b2", metalness: 0.68, roughness: 0.42, side: THREE.DoubleSide });
        material.userData.sourceName = sourceName;
        object.material = material;
        object.userData.structureId = structure;
        runtime.meshes.push({ mesh: object, structure, original: object.material, baseColor: new THREE.Color("#aab1b2") });
      });
      runtime.target.set(0, 0, 0);
      const coreGeometry = new THREE.OctahedronGeometry(0.34, 1);
      const coreMaterial = new THREE.MeshStandardMaterial({ color: "#c8a465", emissive: "#443a28", metalness: 0.7, roughness: 0.28, wireframe: true });
      const core = new THREE.Mesh(coreGeometry, coreMaterial);
      core.position.set(center.x, center.y + extent.y * 0.04, center.z); core.userData.structureId = "core";
      model.add(core); runtime.core = core; runtime.model = model; runtime.scene.add(model);
      runtime.theta = 0.76; runtime.phi = 1.05; runtime.zoom = 1.18; setCamera(runtime); runtime.render();
      setFileName(file.name); setMessage(`${runtime.meshes.length} mesh groups mapped by their skeleton weights. Model stays in this browser session.`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "unknown loader error";
      setMessage(`Could not read this GLB: ${detail}`);
    }
  };

  const selectMesh = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const runtime = runtimeRef.current; const canvas = canvasRef.current;
    if (!runtime || !canvas || !runtime.model) return;
    const bounds = canvas.getBoundingClientRect();
    const point = new THREE.Vector2(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(point, runtime.camera);
    const hit = ray.intersectObject(runtime.model, true).find((item) => item.object.userData.structureId);
    if (hit) onSelect(hit.object.userData.structureId as StructureId);
  };

  return <div className="lailah-inspector">
    <header className="lailah-toolbar">
      <label className="local-model-picker"><Upload size={14}/><span>{fileName || "Load local GLB"}</span><input type="file" accept=".glb,model/gltf-binary" onChange={(event) => void loadFile(event.currentTarget.files?.[0])}/></label>
      <div className="lailah-camera-views" role="group" aria-label="Camera view">
        {(["three-quarter", "front", "rear", "left", "right", "top"] as CameraView[]).map((preset) => <button key={preset} type="button" aria-pressed={view === preset} onClick={() => setView(preset)}>{preset === "three-quarter" ? "3/4" : preset[0].toUpperCase() + preset.slice(1)}</button>)}
      </div>
      <button className="lailah-reset" type="button" onClick={() => setView("three-quarter")}><Rotate3D size={14}/> Reset</button>
      <label className="lailah-weapons"><input type="checkbox" checked={hideWeapons} onChange={(event) => setHideWeapons(event.currentTarget.checked)}/> Hide weapons</label>
    </header>
    <div className="lailah-canvas-wrap"><canvas ref={canvasRef} onClick={selectMesh} aria-label="Interactive local 3D Shell schematic; drag to rotate and use the scroll wheel to zoom"/><div className="lailah-watermark"><Box size={13}/> ARCANE FOUNDRY / LOCAL GEOMETRY</div>{!fileName && <div className="lailah-empty"><strong>Local model schematic</strong><span>Choose a compatible GLB to inspect the geometry with neutral materials.</span></div>}</div>
    <div className="lailah-structure-picks" aria-label="Shell structure selection">{STRUCTURES.map((part) => <button key={part.id} type="button" aria-pressed={selected === part.id} onClick={() => onSelect(part.id)} className={`${selected === part.id ? "active" : ""} ${(structural?.structures[part.id]?.ahp ?? 1) <= 0 ? "destroyed" : ""}`}>{part.name}</button>)}</div>
    <p className="lailah-status" aria-live="polite">{message}</p>
  </div>;
}

function setCamera(runtime: ViewerRuntime) {
  const distance = 12;
  runtime.camera.position.setFromSphericalCoords(distance, runtime.phi, runtime.theta).add(runtime.target);
  runtime.camera.lookAt(runtime.target);
  runtime.camera.zoom = runtime.zoom;
  runtime.camera.updateProjectionMatrix();
}

function getSkinnedBounds(root: THREE.Object3D) {
  const bounds = new THREE.Box3();
  const vertex = new THREE.Vector3();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const position = object.geometry.getAttribute("position");
    if (!position) return;
    const skinned = object as THREE.SkinnedMesh;
    if (skinned.isSkinnedMesh) skinned.skeleton.update();
    for (let index = 0; index < position.count; index++) {
      if (skinned.isSkinnedMesh) skinned.getVertexPosition(index, vertex);
      else vertex.fromBufferAttribute(position, index);
      bounds.expandByPoint(vertex.applyMatrix4(object.matrixWorld));
    }
  });
  return bounds;
}

function syncStructureDisplay(runtime: ViewerRuntime, selected: StructureId, structural: StructureState | null, hideWeapons: boolean) {
  for (const record of runtime.meshes) {
    const destroyed = (structural?.structures[record.structure]?.ahp ?? 1) <= 0;
    const material = Array.isArray(record.mesh.material) ? record.mesh.material[0] : record.mesh.material;
    if (!(material instanceof THREE.MeshStandardMaterial)) continue;
    material.emissive.set(destroyed ? "#7d2724" : record.structure === selected ? "#a7834e" : "#101214");
    material.emissiveIntensity = destroyed ? 0.8 : record.structure === selected ? 0.65 : 0.08;
    material.opacity = destroyed ? 0.42 : 1;
    material.transparent = destroyed;
    record.mesh.visible = !(hideWeapons && /weapon/i.test(material.userData.sourceName ?? ""));
  }
  if (runtime.core) {
    const destroyed = (structural?.structures.core?.ahp ?? 1) <= 0;
    const material = runtime.core.material as THREE.MeshStandardMaterial;
    material.color.set(destroyed ? "#9c3028" : "#c8a465");
    material.emissive.set(destroyed ? "#7d2724" : selected === "core" ? "#c08e42" : "#443a28");
    material.wireframe = selected !== "core" && !destroyed;
    runtime.core.visible = true;
  }
  runtime.render();
}

function disposeModel(runtime: ViewerRuntime) {
  if (!runtime.model) return;
  runtime.scene.remove(runtime.model);
  runtime.model.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) material.dispose();
    }
  });
  runtime.model = null; runtime.meshes = []; runtime.core = null;
}
