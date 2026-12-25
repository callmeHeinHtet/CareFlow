import * as T from "three";
import { buildClinic } from "./clinic-model";

// Pin positions in the same local coordinates as the furniture.
const anchors = [
  [-.25, .87, 5.39], [-4.1, 2.45, 1.9], [-2.23, 2.39, -3.7],
  [3.75, 2.7, -3.85], [5.46, 1.09, -.48], [4.83, 1.23, 3.23],
].map(([x,y,z]) => new T.Vector3(x,y,z));

export function mountClinic(element: HTMLElement, active: number) {
  const canvas = element.querySelector("canvas")!;
  const pins = element.querySelectorAll<HTMLElement>(".map-pin");
  const context = canvas.getContext("webgl2", { antialias:true, alpha:true });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, 1.5), 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const model = buildClinic();
  const camera = new T.OrthographicCamera(-8.6,8.6,6.45,-6.45,.1,80);
  const sun = new T.DirectionalLight(0xfff5e6,1.7);
  sun.position.set(4,12,7);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left:-8,right:8,top:8,bottom:-8,near:1,far:30});
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.normalBias = .018;
  sun.shadow.radius = 3;
  scene.add(model, new T.HemisphereLight(0xf4fcff,0xd3e1ff,1.88), sun);
  const offsets = [0,-.15,.075,.19,.12,-.08];
  let angle = offsets[active] ?? 0, frame = 0;
  const render = () => {
    camera.position.set(Math.sin(Math.PI/4+angle)*20,14.5,Math.cos(Math.PI/4+angle)*20);
    camera.lookAt(0,1.05,0);
    renderer.render(scene,camera);
    pins.forEach((pin,i) => {
      const p = anchors[i].clone().project(camera);
      pin.style.setProperty("--pin-x", (50 + p.x*50) + "%");
      pin.style.setProperty("--pin-y", (50 - p.y*50) + "%");
    });
  };
  const resize = () => {
    const width = element.clientWidth;
    if (width && !context.isContextLost()) {
      renderer.setSize(width,width*.75,false);
      render();
      element.classList.add("has-model");
    }
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const lost = () => {
    cancelAnimationFrame(frame);
    element.classList.remove("has-model");
  };
  canvas.addEventListener("webglcontextlost",lost);
  canvas.addEventListener("webglcontextrestored",resize);
  return {
    select(index: number) {
      cancelAnimationFrame(frame);
      const from = angle, start = performance.now();
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      function tick(time: number) {
        const t = reduced ? 1 : Math.min(1,(time-start)/460);
        angle = from + ((offsets[index] ?? 0)-from)*(1-(1-t)**3);
        render();
        if (t<1) frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost",lost);
      canvas.removeEventListener("webglcontextrestored",resize);
      model.children.forEach(mesh => {
        if (mesh instanceof T.Mesh) {
          mesh.geometry.dispose();
          mesh.material.dispose();
        }
      });
      sun.shadow.dispose();
      renderer.dispose();
    },
  };
}
