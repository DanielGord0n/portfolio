// The DG logo in 3D. The disc in the middle turns while the model on the page is deciding.
import * as T from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
export async function logo(canvas) {
  const text = await (await fetch('/media/logo.svg')).text();
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.5;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1.7, 1, 9000), room = new T.Scene();
  cam.position.z = 1750; room.background = new T.Color(0x0d1210);
  const box = (x, y, z, w, h, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
  box(0, 9, 2, 14, 3, '#fff', 9); box(-7, 2, 7, 6, 9, '#f2fff8', 1.8); box(4, 4, 9, 5, 3, '#e6fff2', 1.5); box(9, -1, 2, 2.4, 12, '#fff', 6); box(0, -9, 3, 14, 2, '#5b8f77', 2);
  scene.environment = new T.PMREMGenerator(r).fromScene(room, 0.012).texture;
  const metal = new T.MeshPhysicalMaterial({ color: 0xc4cec9, metalness: 1, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
  const all = new T.Group(), disc = new T.Group(); scene.add(all);
  for (const p of new SVGLoader().parse(text).paths) for (const s of SVGLoader.createShapes(p)) {
    const g = new T.ExtrudeGeometry(s, { depth: 110, bevelEnabled: true, bevelThickness: 9, bevelSize: 7, bevelOffset: -4, bevelSegments: 6, curveSegments: 40 });
    g.rotateX(Math.PI); g.translate(-419, 236, 55); g.computeBoundingBox();
    const c = g.boundingBox.getCenter(new T.Vector3());
    if (s.holes.length > 1) { g.translate(-c.x, -c.y, 0); disc.position.set(c.x, c.y, 0); disc.add(new T.Mesh(g, metal)); all.add(disc); } else all.add(new T.Mesh(g, metal));
  }
  const light = matchMedia('(prefers-color-scheme: light)'), tone = () => metal.color.set(light.matches ? 0x34443b : 0xc4cec9); tone(); light.onchange = () => { tone(); wake(); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tx = -0.42, ty = 0.1, x = still ? tx : -1.5, y = ty, spin = 0, goal = 0, on = false, seen = true;
  const draw = () => {
    x += (tx - x) * 0.07; y += (ty - y) * 0.07; spin += (goal - spin) * 0.09;
    all.rotation.set(y, x, 0); disc.rotation.y = spin; r.render(scene, cam);
    on = seen && (Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(goal - spin) > 0.0015); if (on) requestAnimationFrame(draw);
  };
  const wake = () => { if (!on && seen) { on = true; requestAnimationFrame(draw); } };
  const size = () => { const b = canvas.getBoundingClientRect(); if (!b.width) return; r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(b.width, b.height, false); cam.aspect = b.width / b.height; cam.updateProjectionMatrix(); wake(); };
  new ResizeObserver(size).observe(canvas); size();
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(canvas);
  if (!still) addEventListener('pointermove', (e) => { tx = -0.42 + (e.clientX / innerWidth - 0.5) * 0.7; ty = 0.1 + (e.clientY / innerHeight - 0.5) * 0.35; wake(); }, { passive: true });
  return { turn: () => { if (!still) { goal = Math.min(goal + 2 * Math.PI, (Math.ceil(spin / (2 * Math.PI)) + 1) * 2 * Math.PI); wake(); } } };
}
