import { useEffect, useRef, useState } from "react";
import {
  AmbientLight, Box3, DirectionalLight, Group, LoadingManager, Material, Mesh, Object3D,
  PerspectiveCamera, Scene, Texture, Vector3, WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { mediaUrl, type MediaAsset } from "../../shared/ipc/media";

function disposeModel(model: Object3D) {
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
  });
  for (const material of materials) {
    for (const value of Object.values(material)) if (value instanceof Texture) textures.add(value);
    material.dispose();
  }
  for (const texture of textures) {
    if (typeof ImageBitmap !== "undefined" && texture.image instanceof ImageBitmap) texture.image.close();
    texture.dispose();
  }
}

async function loadModel(asset: MediaAsset, signal: AbortSignal) {
  const uri = mediaUrl(asset.id);
  const response = await fetch(uri, { signal });
  if (!response.ok || asset.size > 40 * 1024 * 1024) throw new Error("Prévia indisponível para o arquivo.");
  if (asset.original_name.toLowerCase().endsWith(".obj")) return new OBJLoader().parse(await response.text());
  const manager = new LoadingManager();
  manager.setURLModifier((url) => {
    if (url.startsWith("blob:") || url.startsWith("data:")) return url;
    throw new Error("Use um modelo 3D com texturas e geometria incorporadas.");
  });
  return (await new GLTFLoader(manager).parseAsync(await response.arrayBuffer(), "")).scene;
}

export default function ModelPreview({ asset }: { asset: MediaAsset }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("Carregando modelo…");
  const [angle, setAngle] = useState(30);
  const turn = useRef(30);
  const redraw = useRef<(degrees: number) => void>(() => {});
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    if (asset.size > 40 * 1024 * 1024) { setStatus("A prévia 3D aceita arquivos de até 40 MiB."); return; }
    const abort = new AbortController();
    let renderer: WebGLRenderer;
    let loaded: Object3D | undefined;
    try {
      renderer = new WebGLRenderer({ canvas: element, antialias: true, alpha: true });
    } catch {
      setStatus("A prévia 3D exige suporte a WebGL.");
      return;
    }
    const scene = new Scene();
    const pivot = new Group();
    const camera = new PerspectiveCamera(40, 1, .05, 100);
    camera.position.set(0, .8, 4.8);
    camera.lookAt(0, 0, 0);
    const key = new DirectionalLight(0xffffff, 2.8);
    key.position.set(2, 4, 5);
    scene.add(pivot, key, new AmbientLight(0xd5c4ff, 1.6));
    function draw(degrees: number) {
      pivot.rotation.y = degrees * Math.PI / 180;
      renderer.render(scene, camera);
    }
    redraw.current = draw;
    function resize() {
      const width = element!.clientWidth;
      const height = element!.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      draw(turn.current);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    void loadModel(asset, abort.signal).then((model) => {
      if (abort.signal.aborted) { disposeModel(model); return; }
      loaded = model;
      const bounds = new Box3().setFromObject(model);
      const size = bounds.getSize(new Vector3()).length();
      if (!size || !Number.isFinite(size)) throw new Error();
      const scale = 3 / size;
      model.scale.multiplyScalar(scale);
      model.position.addScaledVector(bounds.getCenter(new Vector3()), -scale);
      pivot.add(model);
      setStatus("");
      resize();
    }).catch(() => {
      if (!abort.signal.aborted) setStatus("Modelo incompatível. Use GLB ou glTF autocontido, ou OBJ sem recursos externos.");
    });
    return () => {
      abort.abort(); observer.disconnect(); redraw.current = () => {};
      if (loaded) disposeModel(loaded);
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, [asset]);

  return <div className="studio-record">
    <canvas ref={canvas} aria-label="Prévia do modelo 3D" style={{ width: "100%", height: "min(40vh, 400px)" }} />
    <label>Girar modelo <input type="range" min={-180} max={180} value={angle} disabled={!!status}
      onChange={(event) => { turn.current = Number(event.target.value); setAngle(turn.current); redraw.current(turn.current); }} /></label>
    {status && <p role="status">{status}</p>}
  </div>;
}
