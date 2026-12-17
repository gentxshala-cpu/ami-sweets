// ObjectStage: a 3D object visitors can spin, throw and tap. Needs react 18+, three.
// Draws only while something moves, so an idle page costs nothing.
import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type StageObject = {
  root: THREE.Object3D;
  /** Move things. Return true while still moving. */
  tick?: (dt: number, reduced: boolean) => boolean;
  /** The visitor tapped this mesh. */
  tap?: (hit: THREE.Object3D) => void;
  /** The stage sets this; call it after changing the object. */
  wake?: () => void;
};

type Props = {
  object: StageObject;
  label: string;
  /** Half the width in world units that must stay in view. */
  reach?: number;
  lookAt?: number;
  className?: string;
  /** Shown when the device has no WebGL. Use a real picture. */
  fallback?: ReactNode;
  /** Shadow under the object. Dark grounds need a stronger one. */
  shadow?: { color?: string; opacity?: number };
};

export function ObjectStage({ object, label, reach = 3, lookAt = 0.8, className, fallback, shadow }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = box.current!;
    let gl: THREE.WebGLRenderer;
    try { gl = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
    catch { setFailed(true); return; }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    gl.setPixelRatio(Math.min(devicePixelRatio, 2));
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.shadowMap.enabled = true;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
    el.append(gl.domElement);
    gl.domElement.style.cssText = "display:block;width:100%;height:100%";

    const scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.55;
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.6);
    sun.position.set(-3, 9, 3.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.radius = 6;
    sun.shadow.normalBias = 0.03;
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, far: 20 });
    scene.add(sun);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color: shadow?.color ?? "#3a1a0c", opacity: shadow?.opacity ?? 0.2 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor, object.root);

    const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
    let frame = 0, last = 0, speed = 0, held = false, seen = true;

    const draw = (now: number) => {
      frame = 0;
      const dt = Math.min((now - last) / 1000 || 0.016, 0.04);
      last = now;
      if (!held) {
        object.root.rotation.y += speed * dt;
        speed *= Math.exp(-2.4 * dt);
        if (Math.abs(speed) < 0.02 || reduced.matches) speed = 0;
      }
      const busy = object.tick?.(dt, reduced.matches) ?? false;
      gl.render(scene, cam);
      if ((busy || speed) && seen) wake();
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(draw); };
    object.wake = wake;

    const size = new ResizeObserver(() => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      gl.setSize(w, h, false);
      cam.aspect = w / h;
      const half = Math.tan(THREE.MathUtils.degToRad(14));
      const dist = Math.max(reach / (half * cam.aspect), (reach * 0.86) / half);
      cam.position.set(0, lookAt + dist * 0.46, dist * 0.89);
      cam.lookAt(0, lookAt, 0);
      cam.updateProjectionMatrix();
      wake();
    });
    size.observe(el);
    const view = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
    view.observe(el);

    let x = 0, t = 0, moved = 0;
    const down = (e: PointerEvent) => {
      if (e.button) return;
      held = true; moved = 0; speed = 0; x = e.clientX; t = e.timeStamp;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const dx = e.clientX - x, gap = Math.max(e.timeStamp - t, 1);
      object.root.rotation.y += dx * 0.009;
      speed = speed * 0.6 + ((dx * 0.009) / gap) * 1000 * 0.4;
      moved += Math.abs(dx); x = e.clientX; t = e.timeStamp;
      wake();
    };
    const up = (e: PointerEvent) => {
      if (!held) return;
      held = false;
      if (e.timeStamp - t > 80) speed = 0;
      speed = THREE.MathUtils.clamp(speed, -14, 14);
      if (moved < 6 && e.type === "pointerup") {
        speed = 0;
        const r = el.getBoundingClientRect(), ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), cam);
        const hit = ray.intersectObject(object.root, true)[0];
        if (hit) object.tap?.(hit.object);
      }
      wake();
    };
    const key = (e: KeyboardEvent) => {
      const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!dir) return;
      e.preventDefault();
      if (reduced.matches) object.root.rotation.y += dir * 0.3; else speed += dir * 1.5;
      wake();
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("keydown", key);

    return () => {
      cancelAnimationFrame(frame);
      size.disconnect(); view.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("keydown", key);
      object.wake = undefined;
      scene.remove(object.root);
      floor.geometry.dispose(); (floor.material as THREE.Material).dispose();
      env.dispose(); pm.dispose(); gl.dispose(); gl.domElement.remove();
    };
  }, [object, reach, lookAt, shadow?.color, shadow?.opacity]);

  if (failed) return <div className={className}>{fallback}</div>;
  return <div ref={box} className={className} tabIndex={0} role="img" aria-label={label}
    style={{ touchAction: "pan-y", cursor: "grab" }} />;
}
