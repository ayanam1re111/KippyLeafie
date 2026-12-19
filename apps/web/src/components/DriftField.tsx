import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { PALETTE } from '../three/palette';
import { paintTagFront, paintTagBack } from '../three/cardTexture';
import { DEFAULT_PALETTE } from '../lib/color';
import type { FragmentRecord } from '../data/fragments';

type DriftFieldProps = {
  fragments: FragmentRecord[];
  pinnedIds: string[];
  activeThreadId: string | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onFocusComplete: (id: string) => void;
};

type SlotSize = 'hero' | 'wide' | 'fold' | 'strip' | 'index';

type Slot = {
  x: number; y: number; z: number;
  rotZ: number; rotY: number;
  size: SlotSize;
};

// Asymmetric scatter — clustered around a centre-left anchor, edges bleed out of frame.
const SLOTS: Slot[] = [
  { x: -1.4, y: 0.5, z: 1.9, rotZ: 0.03, rotY: -0.04, size: 'hero' },
  { x: -6.6, y: 2.6, z: -0.6, rotZ: -0.07, rotY: 0.06, size: 'wide' },
  { x: 4.6, y: 3.0, z: -1.4, rotZ: 0.06, rotY: -0.05, size: 'fold' },
  { x: 7.6, y: -0.7, z: -2.6, rotZ: -0.05, rotY: -0.1, size: 'strip' },
  { x: -7.8, y: -1.9, z: -2.2, rotZ: 0.09, rotY: 0.12, size: 'index' },
  { x: 2.4, y: -3.1, z: -0.3, rotZ: -0.03, rotY: 0.04, size: 'wide' },
  { x: -3.6, y: -3.6, z: -1.5, rotZ: 0.05, rotY: -0.06, size: 'fold' },
  { x: 5.9, y: 1.0, z: 0.9, rotZ: -0.08, rotY: 0.08, size: 'index' },
  { x: 0.6, y: 4.2, z: -3.2, rotZ: 0.04, rotY: 0.03, size: 'strip' },
];

export const SLOT_SIZE: Record<SlotSize, { w: number; h: number }> = {
  hero: { w: 5.2, h: 3.35 },
  wide: { w: 4.6, h: 2.7 },
  fold: { w: 3.7, h: 3.2 },
  strip: { w: 4.3, h: 2.1 },
  index: { w: 3.5, h: 2.85 },
};

const FOV = 38;
const HOME_POS = new THREE.Vector3(0, 0.7, 16.8);
const HOME_LOOK = new THREE.Vector3(0, 0.15, -0.8);
const FLOOR_Y = -6.4;

const PARTICLE_VERTEX = `
attribute float aSize;
attribute vec3 aColor;
attribute float aPhase;
uniform float uTime;
uniform float uPulse;
uniform vec3 uPulseOrigin;
uniform float uPixelRatio;
varying vec3 vColor;
varying float vGlow;
void main() {
  vec3 p = position;
  p.y += sin(uTime * 0.3 + aPhase) * 0.45;
  p.x += cos(uTime * 0.22 + aPhase * 1.7) * 0.4;
  p.z += sin(uTime * 0.17 + aPhase * 2.3) * 0.3;
  vec3 d = p - uPulseOrigin;
  float dist = max(length(d), 0.001);
  float wave = exp(-pow(dist - uPulse * 16.0, 2.0) * 0.3) * (1.0 - uPulse);
  p += (d / dist) * wave * 2.6;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = min(aSize * uPixelRatio * (120.0 / -mv.z) * (1.0 + wave * 1.8), 20.0 * uPixelRatio);
  vColor = aColor;
  vGlow = wave;
}`;

const PARTICLE_FRAGMENT = `
precision mediump float;
varying vec3 vColor;
varying float vGlow;
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  float alpha = smoothstep(0.5, 0.08, d) * (0.34 + vGlow * 0.5);
  gl_FragColor = vec4(vColor, alpha);
}`;

export function DriftField(props: DriftFieldProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<{ sync: () => void; focus: (id: string | null) => void } | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      mount.classList.add('webgl-unavailable');
      return;
    }
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.6 : 1.8));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.domElement.classList.add('rack-canvas');
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(new THREE.Color(PALETTE.bg), 0.012);

    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
    const camPos = HOME_POS.clone();
    const camLook = HOME_LOOK.clone();
    const fitDistance = () => {
      const aspect = mount.clientWidth / Math.max(1, mount.clientHeight);
      return aspect < 0.75 ? 27 : aspect < 1.1 ? 22 : HOME_POS.z;
    };
    camPos.z = fitDistance();
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envMap = pmrem.fromScene(new RoomEnvironment(), 0.06).texture;
    scene.environment = envMap;

    // Lighting — bright cool studio over the paper field.
    const hemi = new THREE.HemisphereLight('#FFFFFF', new THREE.Color(PALETTE.bgDeep), 0.72);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#FFFFFF', 1.55);
    key.position.set(6, 12, 9);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -16;
    key.shadow.camera.right = 16;
    key.shadow.camera.top = 16;
    key.shadow.camera.bottom = -10;
    key.shadow.camera.far = 46;
    key.shadow.bias = -0.0004;
    scene.add(key);
    const cyanLight = new THREE.PointLight(PALETTE.blue, 9, 26, 1.9);
    cyanLight.position.set(-9, 4, 6);
    scene.add(cyanLight);
    const violetLight = new THREE.PointLight(PALETTE.rail, 7, 26, 1.9);
    violetLight.position.set(9, 6, -7);
    scene.add(violetLight);

    // Shadow catcher — grounds the floating cards without a visible floor.
    const catcher = new THREE.Mesh(
      new THREE.PlaneGeometry(220, 220),
      new THREE.ShadowMaterial({ opacity: 0.13, color: new THREE.Color(PALETTE.ink) }),
    );
    catcher.rotation.x = -Math.PI / 2;
    catcher.position.y = FLOOR_Y;
    catcher.receiveShadow = true;
    scene.add(catcher);

    const world = new THREE.Group();
    scene.add(world);

    // Drifting shards — cool ink dots on the light field.
    const particleCount = reducedMotion ? 0 : isMobile ? 110 : 260;
    let particleMaterial: THREE.ShaderMaterial | null = null;
    if (particleCount > 0) {
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      const sizes = new Float32Array(particleCount);
      const phases = new Float32Array(particleCount);
      const palette = [
        new THREE.Color(PALETTE.klein),
        new THREE.Color(PALETTE.blue),
        new THREE.Color(PALETTE.rail),
        new THREE.Color(PALETTE.rail),
      ];
      let seed = 1234567;
      const rand = () => {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        return seed / 0x7fffffff;
      };
      for (let i = 0; i < particleCount; i += 1) {
        positions[i * 3] = (rand() - 0.5) * 34;
        positions[i * 3 + 1] = (rand() - 0.5) * 16 + 0.6;
        positions[i * 3 + 2] = -13 + rand() * 16;
        const c = palette[Math.floor(rand() * palette.length)];
        colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
        sizes[i] = 0.55 + rand() * 1.4;
        phases[i] = rand() * Math.PI * 2;
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
      geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
      geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
      particleMaterial = new THREE.ShaderMaterial({
        vertexShader: PARTICLE_VERTEX,
        fragmentShader: PARTICLE_FRAGMENT,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uPulse: { value: 1 },
          uPulseOrigin: { value: new THREE.Vector3(0, 0, 0) },
          uPixelRatio: { value: renderer.getPixelRatio() },
        },
      });
      scene.add(new THREE.Points(geometry, particleMaterial));
    }

    // Memory-wake ripple ring on the shadow plane.
    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.94, 1, 64),
      new THREE.MeshBasicMaterial({ color: PALETTE.klein, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.visible = false;
    scene.add(ripple);

    const threadGroup = new THREE.Group();
    world.add(threadGroup);

    // ---- Cards ----
    type CardNode = {
      id: string;
      slotIndex: number;
      group: THREE.Group;
      mesh: THREE.Mesh<THREE.BoxGeometry, Array<THREE.MeshStandardMaterial | THREE.MeshBasicMaterial>>;
      basePos: THREE.Vector3;
      phase: number;
      opacity: number;
      targetOpacity: number;
      hoverEase: number;
      pinned: boolean;
      leaving: boolean;
      entrance: { from: THREE.Vector3; t: number } | null;
    };

    const cards = new Map<string, CardNode>();
    const slotOfId = new Map<string, number>();
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-10, -10);
    let hoveredId: string | null = null;
    let focusId: string | null = null;
    let focusTween: gsap.core.Tween | null = null;
    let drag = { active: false, moved: false, startX: 0, startY: 0, yaw: 0, pitch: 0, pointerId: -1 };
    let yawTarget = 0;
    let pitchTarget = 0;
    let yaw = 0;
    let pitch = 0;
    let yawVelocity = 0;
    let cameraDistance = camPos.z;
    let clockStart = -1;

    const cardMaterialsFor = (fragment: FragmentRecord, slotIndex: number) => {
      const frontCanvas = document.createElement('canvas');
      paintTagFront(frontCanvas, fragment, slotIndex, DEFAULT_PALETTE);
      const backCanvas = document.createElement('canvas');
      paintTagBack(backCanvas, fragment, slotIndex, DEFAULT_PALETTE);
      const frontTexture = new THREE.CanvasTexture(frontCanvas);
      frontTexture.colorSpace = THREE.SRGBColorSpace;
      frontTexture.anisotropy = 4;
      const backTexture = new THREE.CanvasTexture(backCanvas);
      backTexture.colorSpace = THREE.SRGBColorSpace;
      const edge = new THREE.MeshStandardMaterial({ color: '#E4E0D6', roughness: 0.9, metalness: 0, transparent: true, envMapIntensity: 0.25 });
      // Faces are unlit & tone-map-exempt so the printed card art keeps its exact ink and paper values.
      const front = new THREE.MeshBasicMaterial({ map: frontTexture, transparent: true, toneMapped: false });
      const back = new THREE.MeshBasicMaterial({ map: backTexture, transparent: true, toneMapped: false });
      return [edge, edge, edge, edge, front, back];
    };

    const slotPos = (slotIndex: number) => {
      const s = SLOTS[slotIndex % SLOTS.length];
      return new THREE.Vector3(s.x, s.y, s.z);
    };

    const buildCardMesh = (node: CardNode, slotIndex: number) => {
      const fragment = propsRef.current.fragments.find((f) => f.id === node.id);
      if (!fragment) return;
      const size = SLOT_SIZE[SLOTS[slotIndex % SLOTS.length].size];
      const old = node.mesh;
      if (old) {
        node.group.remove(old);
        old.geometry.dispose();
        old.material.forEach((m) => { m.map?.dispose(); m.dispose(); });
      }
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(size.w, size.h, 0.05), cardMaterialsFor(fragment, slotIndex));
      mesh.castShadow = true;
      mesh.userData.fragmentId = node.id;
      node.group.add(mesh);
      node.mesh = mesh;
    };

    const applySlotRotation = (node: CardNode, slotIndex: number) => {
      const s = SLOTS[slotIndex % SLOTS.length];
      node.group.rotation.set(0, s.rotY, s.rotZ);
    };

    const spawnCard = (fragment: FragmentRecord, slotIndex: number) => {
      const group = new THREE.Group();
      world.add(group);
      const base = slotPos(slotIndex);
      group.position.copy(base);
      const node: CardNode = {
        id: fragment.id,
        slotIndex,
        group,
        mesh: undefined as unknown as CardNode['mesh'],
        basePos: base,
        phase: (slotIndex * 1.7 + fragment.id.length) % (Math.PI * 2),
        opacity: 0,
        targetOpacity: 0,
        hoverEase: 0,
        pinned: propsRef.current.pinnedIds.includes(fragment.id),
        leaving: false,
        entrance: null,
      };
      buildCardMesh(node, slotIndex);
      applySlotRotation(node, slotIndex);
      cards.set(fragment.id, node);
      slotOfId.set(fragment.id, slotIndex);
      if (!reducedMotion) {
        // Entrance: rise from deeper space into the scatter.
        group.position.set(base.x * 1.2, base.y - 3.5, base.z - 7);
        group.scale.setScalar(0.7);
        gsap.to(group.position, { x: base.x, y: base.y, z: base.z, duration: 1.5, ease: 'power3.out', delay: slotIndex * 0.08 });
        gsap.to(group.scale, { x: 1, y: 1, z: 1, duration: 1.5, ease: 'power3.out', delay: slotIndex * 0.08 });
        gsap.to(node, { targetOpacity: 1, duration: 0.01, delay: slotIndex * 0.08 });
      } else {
        node.opacity = 1;
        node.targetOpacity = 1;
      }
      return node;
    };

    const removeCard = (node: CardNode) => {
      node.leaving = true;
      const finish = () => {
        world.remove(node.group);
        node.mesh.geometry.dispose();
        node.mesh.material.forEach((m) => { m.map?.dispose(); m.dispose(); });
        cards.delete(node.id);
        slotOfId.delete(node.id);
      };
      if (!reducedMotion) {
        gsap.to(node.group.position, { z: node.basePos.z - 8, y: node.basePos.y - 2, duration: 0.5, ease: 'power2.in' });
        gsap.to(node, { targetOpacity: 0, duration: 0.01 });
        window.setTimeout(finish, 520);
      } else {
        finish();
      }
    };

    /** Reconcile scene cards with props: spawn / remove / re-slot / repaint. */
    const sync = () => {
      const { fragments, pinnedIds } = propsRef.current;
      const wanted = new Set(fragments.map((f) => f.id));
      for (const [id, node] of [...cards]) {
        if (!wanted.has(id)) removeCard(node);
      }
      const usedSlots = new Set<number>();
      for (const fragment of fragments) {
        const existing = slotOfId.get(fragment.id);
        if (existing !== undefined && pinnedIds.includes(fragment.id)) usedSlots.add(existing);
      }
      const freeSlots = SLOTS.map((_, i) => i).filter((i) => !usedSlots.has(i));
      let cursor = 0;
      for (const fragment of fragments) {
        const isPinned = pinnedIds.includes(fragment.id);
        let slotIndex = slotOfId.get(fragment.id);
        if (slotIndex === undefined || (!isPinned && !usedSlots.has(slotIndex))) {
          slotIndex = freeSlots[cursor] ?? 0;
          usedSlots.add(slotIndex);
          cursor += 1;
        }
        const node = cards.get(fragment.id);
        if (!node) {
          spawnCard(fragment, slotIndex);
        } else if (node.slotIndex !== slotIndex) {
          // Shuffle: dive out, reappear at the new slot.
          node.leaving = true;
          gsap.to(node.group.position, { z: node.basePos.z - 7, y: node.basePos.y - 2.4, duration: 0.45, ease: 'power2.in' });
          gsap.to(node, { targetOpacity: 0, duration: 0.01 });
          window.setTimeout(() => {
            if (disposed || !cards.has(fragment.id)) return;
            node.slotIndex = slotIndex;
            slotOfId.set(fragment.id, slotIndex);
            node.basePos = slotPos(slotIndex);
            buildCardMesh(node, slotIndex);
            applySlotRotation(node, slotIndex);
            node.leaving = false;
            node.group.position.set(node.basePos.x * 1.15, node.basePos.y - 3, node.basePos.z - 6);
            gsap.to(node.group.position, { x: node.basePos.x, y: node.basePos.y, z: node.basePos.z, duration: 1.3, ease: 'power3.out' });
            gsap.to(node, { targetOpacity: 1, duration: 0.01 });
          }, 470);
          slotOfId.set(fragment.id, slotIndex);
        }
      }
      for (const fragment of fragments) {
        const node = cards.get(fragment.id);
        if (!node) continue;
        const pinned = pinnedIds.includes(fragment.id);
        if (pinned !== node.pinned) {
          node.pinned = pinned;
          buildCardMesh(node, node.slotIndex);
        }
      }
      syncThreads();
    };

    const syncThreads = () => {
      for (const child of [...threadGroup.children]) {
        threadGroup.remove(child);
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          (child.material as THREE.Material).dispose();
        }
      }
      const { activeThreadId, fragments } = propsRef.current;
      if (!activeThreadId) return;
      const active = fragments.find((f) => f.id === activeThreadId);
      const activeNode = cards.get(activeThreadId);
      if (!active || !activeNode) return;
      const from = new THREE.Vector3();
      activeNode.mesh.getWorldPosition(from);
      world.worldToLocal(from);
      for (const relatedId of active.relatedIds) {
        const relatedNode = cards.get(relatedId);
        if (!relatedNode) continue;
        const to = new THREE.Vector3();
        relatedNode.mesh.getWorldPosition(to);
        world.worldToLocal(to);
        const mid = new THREE.Vector3().lerpVectors(from, to, 0.5);
        mid.y += 0.9 + from.distanceTo(to) * 0.09;
        mid.z += 0.5;
        const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
        const tubeMesh = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 40, 0.016, 6, false),
          new THREE.MeshBasicMaterial({ color: PALETTE.klein, transparent: true, opacity: 0, depthWrite: false }),
        );
        threadGroup.add(tubeMesh);
        for (const p of [from, to]) {
          const dot = new THREE.Mesh(
            new THREE.SphereGeometry(0.07, 12, 10),
            new THREE.MeshBasicMaterial({ color: PALETTE.klein, transparent: true, opacity: 0, depthWrite: false }),
          );
          dot.position.copy(p);
          threadGroup.add(dot);
        }
      }
      for (const child of threadGroup.children) {
        gsap.to((child as THREE.Mesh).material as THREE.Material, { opacity: 0.75, duration: 0.5, ease: 'power2.out' });
      }
    };

    // ---- Focus ----
    const focus = (id: string | null) => {
      if (id === focusId) return;
      focusTween?.kill();
      if (!id) {
        focusId = null;
        focusTween = gsap.to(camPos, { x: HOME_POS.x, y: HOME_POS.y, z: fitDistance(), duration: 1.15, ease: 'power3.inOut' });
        gsap.to(camLook, { x: HOME_LOOK.x, y: HOME_LOOK.y, z: HOME_LOOK.z, duration: 1.15, ease: 'power3.inOut' });
        for (const node of cards.values()) node.targetOpacity = 1;
        syncThreads();
        return;
      }
      const node = cards.get(id);
      if (!node) return;
      focusId = id;
      const cardPos = new THREE.Vector3();
      node.mesh.getWorldPosition(cardPos);
      const dim = SLOT_SIZE[SLOTS[node.slotIndex % SLOTS.length].size];
      const aspect = mount.clientWidth / Math.max(1, mount.clientHeight);
      const dist = Math.max(dim.w / aspect, dim.h) / (2 * Math.tan((FOV * Math.PI) / 360)) * 1.32;
      const dir = new THREE.Vector3().subVectors(cardPos, camPos);
      dir.y *= 0.1;
      dir.normalize();
      const dest = cardPos.clone().addScaledVector(dir, dist);
      focusTween = gsap.to(camPos, {
        x: dest.x, y: dest.y, z: dest.z, duration: 1.2, ease: 'power3.inOut',
        onComplete: () => { if (focusId === id) propsRef.current.onFocusComplete(id); },
      });
      gsap.to(camLook, { x: cardPos.x, y: cardPos.y, z: cardPos.z, duration: 1.2, ease: 'power3.inOut' });
      for (const other of cards.values()) other.targetOpacity = other.id === id ? 1 : 0.08;
    };

    // ---- Pointer ----
    const updateNdc = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    };

    const fireRipple = () => {
      raycaster.setFromCamera(pointerNdc, camera);
      const origin = raycaster.ray.origin;
      const direction = raycaster.ray.direction;
      if (direction.y >= -0.001) return;
      const t = (FLOOR_Y - origin.y) / direction.y;
      if (t < 0) return;
      const point = origin.clone().addScaledVector(direction, t);
      if (Math.abs(point.x) > 40 || Math.abs(point.z) > 40) return;
      ripple.position.set(point.x, FLOOR_Y + 0.02, point.z);
      ripple.visible = true;
      ripple.scale.setScalar(0.4);
      (ripple.material as THREE.MeshBasicMaterial).opacity = 0.45;
      gsap.to(ripple.scale, { x: 12, y: 12, z: 12, duration: 1.4, ease: 'power2.out' });
      gsap.to(ripple.material as THREE.MeshBasicMaterial, { opacity: 0, duration: 1.4, ease: 'power2.out', onComplete: () => { ripple.visible = false; } });
      if (particleMaterial) {
        particleMaterial.uniforms.uPulseOrigin.value.copy(point);
        gsap.fromTo(particleMaterial.uniforms.uPulse, { value: 0 }, { value: 1, duration: 1.7, ease: 'power1.out' });
      }
    };

    const pickCard = (): string | null => {
      raycaster.setFromCamera(pointerNdc, camera);
      const meshes: THREE.Object3D[] = [];
      for (const node of cards.values()) if (!node.leaving) meshes.push(node.mesh);
      const hits = raycaster.intersectObjects(meshes, false);
      return hits.length ? (hits[0].object.userData.fragmentId as string) : null;
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      updateNdc(event);
      drag = { active: true, moved: false, startX: event.clientX, startY: event.clientY, yaw: yawTarget, pitch: pitchTarget, pointerId: event.pointerId };
      renderer.domElement.setPointerCapture(event.pointerId);
    };

    const handlePointerMove = (event: PointerEvent) => {
      updateNdc(event);
      if (!drag.active) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 6) drag.moved = true;
      if (drag.moved && !focusId) {
        yawVelocity = dx * 0.00016;
        yawTarget = drag.yaw + dx * 0.0038;
        pitchTarget = THREE.MathUtils.clamp(drag.pitch + dy * 0.002, -0.12, 0.18);
      }
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (!drag.active || drag.pointerId !== event.pointerId) return;
      const wasDrag = drag.moved;
      drag.active = false;
      try { renderer.domElement.releasePointerCapture(event.pointerId); } catch { /* noop */ }
      if (!wasDrag) {
        updateNdc(event);
        const hit = pickCard();
        if (hit && !focusId) propsRef.current.onSelect(hit);
        else if (!hit) fireRipple();
      }
    };

    const handleWheel = (event: WheelEvent) => {
      if (focusId) return;
      event.preventDefault();
      const fit = fitDistance();
      cameraDistance = THREE.MathUtils.clamp(cameraDistance + event.deltaY * 0.008, fit - 4.5, fit + 4);
      camPos.z = cameraDistance;
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointercancel', handlePointerUp);
    renderer.domElement.addEventListener('wheel', handleWheel, { passive: false });

    // ---- Resize ----
    const resize = () => {
      const width = mount.clientWidth || 1;
      const height = mount.clientHeight || 1;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      world.scale.setScalar(camera.aspect < 0.75 ? 0.8 : 1);
      if (particleMaterial) particleMaterial.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    // ---- Frame loop ----
    const projected = new THREE.Vector3();
    let raf = 0;
    const animate = (nowMs: number) => {
      if (disposed) return;
      if (clockStart < 0) clockStart = nowMs;
      const time = (nowMs - clockStart) / 1000;

      yawVelocity *= 0.94;
      if (!drag.active) yawTarget += yawVelocity * 16;
      yaw = THREE.MathUtils.lerp(yaw, yawTarget, 0.07);
      pitch = THREE.MathUtils.lerp(pitch, pitchTarget, 0.07);
      const parallaxX = pointerNdc.x > -5 && !focusId ? pointerNdc.x * 0.045 : 0;
      const parallaxY = pointerNdc.x > -5 && !focusId ? pointerNdc.y * 0.025 : 0;
      world.rotation.y = yaw + parallaxX + (reducedMotion ? 0 : Math.sin(time * 0.05) * 0.012);
      world.rotation.x = pitch + parallaxY;

      if (!focusId && !drag.moved) {
        const hit = pointerNdc.x > -5 ? pickCard() : null;
        hoveredId = hit;
        renderer.domElement.style.cursor = hit ? 'pointer' : drag.active ? 'grabbing' : 'grab';
      } else if (focusId) {
        hoveredId = null;
        renderer.domElement.style.cursor = 'default';
      }

      const { activeThreadId, fragments } = propsRef.current;
      const activeFragment = activeThreadId ? fragments.find((f) => f.id === activeThreadId) : null;
      const connected = new Set(activeFragment ? [activeFragment.id, ...activeFragment.relatedIds] : []);

      for (const node of cards.values()) {
        const isHovered = node.id === hoveredId;
        node.hoverEase = THREE.MathUtils.lerp(node.hoverEase, isHovered ? 1 : 0, 0.12);
        if (!focusId && !node.leaving) {
          const threadDim = activeFragment && !connected.has(node.id);
          node.targetOpacity = threadDim ? 0.2 : 1;
        }
        node.opacity = THREE.MathUtils.lerp(node.opacity, node.targetOpacity, 0.09);
        for (const m of node.mesh.material) m.opacity = node.opacity;

        const s = SLOTS[node.slotIndex % SLOTS.length];
        // Memory-wake: cards near the pointer lean toward it in depth.
        node.mesh.getWorldPosition(projected);
        projected.project(camera);
        const d = Math.hypot(projected.x - pointerNdc.x, projected.y - pointerNdc.y);
        const wake = !focusId && pointerNdc.x > -5 ? Math.max(0, 1 - d / 0.5) : 0;

        const floatY = reducedMotion ? 0 : Math.sin(time * 0.5 + node.phase) * 0.16;
        const floatX = reducedMotion ? 0 : Math.cos(time * 0.38 + node.phase * 1.4) * 0.1;
        node.group.position.x = node.basePos.x + floatX;
        node.group.position.y = node.basePos.y + floatY + node.hoverEase * 0.16;
        node.group.position.z = node.basePos.z + node.hoverEase * 1.05 + wake * 0.5;

        const rotSway = reducedMotion ? 0 : Math.sin(time * 0.42 + node.phase) * 0.012;
        node.group.rotation.x = wake * 0.06 + node.hoverEase * -0.05;
        node.group.rotation.y = s.rotY + rotSway + node.hoverEase * -s.rotY * 0.7;
        node.group.rotation.z = s.rotZ * (1 - node.hoverEase * 0.75) + rotSway * 0.6;
        const scale = 1 + node.hoverEase * 0.045 + (focusId === node.id ? 0.02 : 0);
        node.group.scale.setScalar(scale * (camera.aspect < 0.75 ? 1 : 1));
      }

      if (particleMaterial) particleMaterial.uniforms.uTime.value = time;
      camera.position.copy(camPos);
      camera.lookAt(camLook);
      renderer.render(scene, camera);
      raf = window.requestAnimationFrame(animate);
    };
    raf = window.requestAnimationFrame(animate);

    apiRef.current = { sync, focus };
    sync();

    if (document.fonts?.ready) {
      const repaint = () => {
        if (disposed) return;
        for (const node of cards.values()) buildCardMesh(node, node.slotIndex);
      };
      document.fonts.ready.then(() => {
        // Wait explicitly for the faces painted onto card canvases.
        Promise.all([
          document.fonts.load('500 46px "Newsreader"'),
          document.fonts.load('900 120px "Be Vietnam Pro"'),
          document.fonts.load('500 21px "Be Vietnam Pro"'),
        ]).catch(() => undefined).then(repaint);
      });
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      gsap.globalTimeline.clear();
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointercancel', handlePointerUp);
      renderer.domElement.removeEventListener('wheel', handleWheel);
      for (const node of cards.values()) {
        node.mesh.geometry.dispose();
        node.mesh.material.forEach((m) => { m.map?.dispose(); m.dispose(); });
      }
      cards.clear();
      scene.traverse((child) => {
        if (child instanceof THREE.Mesh || child instanceof THREE.Points) {
          child.geometry.dispose();
          const material = child.material as THREE.Material | THREE.Material[];
          if (Array.isArray(material)) material.forEach((m) => m.dispose());
          else material.dispose();
        }
      });
      envMap.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      apiRef.current = null;
    };
  }, []);

  useEffect(() => {
    apiRef.current?.sync();
  }, [props.fragments, props.pinnedIds, props.activeThreadId]);

  useEffect(() => {
    apiRef.current?.focus(props.selectedId);
  }, [props.selectedId]);

  return (
    <div className="rack-scene" ref={mountRef}>
      <div className="webgl-fallback" role="status">
        <span>The installation needs WebGL.</span>
        <small>Enable WebGL to walk the memory field.</small>
      </div>
      <div className="scene-accessible-list" aria-label="Reading fragments">
        {props.fragments.map((fragment) => (
          <button key={fragment.id} type="button" onClick={() => props.onSelect(fragment.id)}>
            {fragment.type} from {fragment.book}: {fragment.body}
          </button>
        ))}
      </div>
    </div>
  );
}
