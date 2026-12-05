import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PALETTE, TAG_PAPERS } from '../../three/palette';
import { type BookRecord, type BookStatus } from '../../data/books';

const BASE_Y = -1.285;
const SHELF_TOP = -1.355;
const MAX_DRAG = 2.8;

/*  muted real-book colours: no saturated orange / Klein blue spines. */
const SPINE_COLORS = [
  '#5E7FA3', '#F1EFE7', '#D3B65F', '#315C50', '#C7B99F',
  '#A85F55', '#D2A3AF', '#D8D5CD', '#A8A0C2', '#BF6681',
  '#737844', '#8A6045', '#6F3340', '#52606D', '#C9A66A',
];

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function hexToRgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function shade(hex: string, amount: number): string {
  const [r, g, b] = hexToRgb(hex);
  const next = (channel: number) => Math.max(0, Math.min(255, Math.round(channel + amount)));
  return `#${[next(r), next(g), next(b)].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return (r * 299 + g * 587 + b * 114) / 1000;
}

/* 材质基准复制自 RackCarousel.tsx，保持首页衣架的银灰金属语言。 */
function createShelfMaterials() {
  const chrome = new THREE.MeshStandardMaterial({
    color: PALETTE.metal,
    metalness: 1,
    roughness: 0.15,
    envMapIntensity: 1.3,
  });

  const brushedSilver = new THREE.MeshStandardMaterial({
    color: '#C9CDD2',
    metalness: 0.96,
    roughness: 0.24,
    envMapIntensity: 1.45,
  });

  const gunmetal = new THREE.MeshStandardMaterial({
    color: PALETTE.metalDark,
    metalness: 0.9,
    roughness: 0.3,
    envMapIntensity: 1.1,
  });

  const connector = new THREE.MeshStandardMaterial({
    color: PALETTE.connector,
    metalness: 0.82,
    roughness: 0.34,
    envMapIntensity: 0.85,
  });

  return { chrome, brushedSilver, gunmetal, connector };
}

type ShelfMaterials = ReturnType<typeof createShelfMaterials>;

export type ShelfHover = {
  book: BookRecord;
  x: number;
  y: number;
} | null;

function makePaperFiberTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let index = 0; index < 2400; index += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const length = 2 + Math.random() * 14;
    const alpha = 0.035 + Math.random() * 0.075;
    ctx.strokeStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    ctx.lineWidth = Math.random() > 0.82 ? 1.4 : 0.65;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (Math.random() - 0.5) * 2.4, y + length);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.5, 7);
  texture.anisotropy = 8;
  return texture;
}

function statusLabel(status: BookStatus): string {
  if (status === 'want') return 'WANT';
  if (status === 'reading') return 'READING';
  return 'FINISHED';
}

function makeSpineTexture(book: BookRecord, index: number): THREE.CanvasTexture {
  const base = SPINE_COLORS[index % SPINE_COLORS.length];
  const dark = luminance(base) < 128;
  const ink = dark ? 'rgba(246,246,242,0.92)' : 'rgba(24,25,27,0.88)';
  const softInk = dark ? 'rgba(246,246,242,0.68)' : 'rgba(24,25,27,0.62)';

  const canvas = document.createElement('canvas');
  canvas.width = 224;
  canvas.height = 860;
  const ctx = canvas.getContext('2d')!;

  const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
  gradient.addColorStop(0, shade(base, dark ? 12 : -8));
  gradient.addColorStop(0.48, base);
  gradient.addColorStop(1, shade(base, dark ? -6 : 10));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // paper fibres and spine wear
  for (let i = 0; i < 1250; i += 1) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const alpha = 0.025 + Math.random() * 0.055;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    ctx.fillRect(x, y, 0.8 + Math.random() * 1.4, 2 + Math.random() * 8);
  }

  ctx.fillStyle = dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
  ctx.fillRect(0, 0, 12, canvas.height);
  ctx.fillStyle = dark ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.12)';
  ctx.fillRect(canvas.width - 10, 0, 10, canvas.height);

  ctx.save();
  ctx.translate(canvas.width / 2 + 5, canvas.height / 2 - 22);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 31px "IBM Plex Mono", sans-serif';
  ctx.fillStyle = ink;
  ctx.fillText(book.title.toUpperCase(), 0, 0, 620);
  ctx.restore();

  ctx.save();
  ctx.translate(42, canvas.height / 2 - 18);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 13px "IBM Plex Mono", monospace';
  ctx.fillStyle = softInk;
  ctx.fillText(book.author.toUpperCase(), 0, 0, 610);
  ctx.restore();

  // neutral bottom archive label, not a status colour band
  ctx.fillStyle = dark ? 'rgba(246,246,242,0.82)' : 'rgba(255,255,255,0.72)';
  ctx.fillRect(18, canvas.height - 72, canvas.width - 36, 42);
  ctx.strokeStyle = dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.12)';
  ctx.strokeRect(18, canvas.height - 72, canvas.width - 36, 42);
  ctx.font = '700 12px "IBM Plex Mono", monospace';
  ctx.fillStyle = 'rgba(24,25,27,0.72)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${statusLabel(book.status)} / ${book.totalPages}`, canvas.width / 2, canvas.height - 51);

  if (book.favorite) {
    ctx.beginPath();
    ctx.arc(canvas.width / 2, 56, 9, 0, Math.PI * 2);
    ctx.fillStyle = dark ? '#D7DBE0' : '#8B9097';
    ctx.fill();
    ctx.strokeStyle = dark ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function ShelfEnvironment() {
  const { gl, scene } = useThree();
  useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.06).texture;
    return () => {
      scene.environment = null;
      pmrem.dispose();
    };
  }, [gl, scene]);
  return null;
}

function ShelfEdge({ materials }: { materials: ShelfMaterials }) {
  return (
    <group>
      <mesh position={[2.55, SHELF_TOP - 0.08, 0.72]} castShadow receiveShadow material={materials.brushedSilver}>
        <boxGeometry args={[13.7, 0.16, 2.35]} />
      </mesh>
      <mesh position={[2.58, SHELF_TOP + 0.02, 1.92]} castShadow material={materials.chrome}>
        <boxGeometry args={[13.85, 0.09, 0.1]} />
      </mesh>
      <mesh position={[2.58, SHELF_TOP - 0.23, 1.98]} castShadow material={materials.gunmetal}>
        <boxGeometry args={[13.85, 0.32, 0.08]} />
      </mesh>

      {Array.from({ length: 9 }, (_, index) => {
        const x = -3.55 + index * 1.55;
        return (
          <mesh
            key={index}
            position={[x, SHELF_TOP + 0.08, 2.04]}
            rotation={[Math.PI / 2, 0, 0]}
            material={materials.connector}
          >
            <cylinderGeometry args={[0.052, 0.052, 0.055, 18]} />
          </mesh>
        );
      })}
    </group>
  );
}

function SpineBook({
  book,
  index,
  x,
  thickness,
  height,
  lean,
  hoverIndex,
  pulling,
  transitionKey,
  transitioning,
  dragMovedRef,
  onHover,
  onSelect,
  fiberTexture,
}: {
  book: BookRecord;
  index: number;
  x: number;
  thickness: number;
  height: number;
  lean: number;
  hoverIndex: number | null;
  pulling: boolean;
  transitionKey: number;
  transitioning: boolean;
  dragMovedRef: RefObject<boolean>;
  onHover: (hover: ShelfHover) => void;
  onSelect: (book: BookRecord) => void;
  fiberTexture: THREE.CanvasTexture;
}) {
  const group = useRef<THREE.Group>(null);
  const target = useMemo(() => new THREE.Vector3(x, BASE_Y + height / 2, 0.1), [x, height]);
  const seed = useMemo(() => {
    const value = hashString(`${book.slug}-${transitionKey}`);
    return {
      x: (value - 0.5) * 1.8,
      y: 0.45 + hashString(`${book.title}-y`) * 1.0,
      z: 0.35 + hashString(`${book.author}-z`) * 0.8,
      r: (hashString(`${book.slug}-r`) - 0.5) * 1.8,
    };
  }, [book, transitionKey]);

  const texture = useMemo(() => makeSpineTexture(book, index), [book, index]);
  const materials = useMemo(() => {
    const base = SPINE_COLORS[index % SPINE_COLORS.length];
    const edgeColor = shade(base, luminance(base) < 128 ? 8 : -10);
    const paperBump = {
      bumpMap: fiberTexture,
      bumpScale: 0.045,
      roughness: 0.94,
      metalness: 0,
    };
    const edge = new THREE.MeshStandardMaterial({ color: edgeColor, ...paperBump });
    const face = new THREE.MeshStandardMaterial({ map: texture, ...paperBump, roughness: 0.96 });
    const topBottom = new THREE.MeshStandardMaterial({ color: shade(base, luminance(base) < 128 ? 18 : -18), ...paperBump });
    const back = new THREE.MeshStandardMaterial({ color: shade(base, luminance(base) < 128 ? -12 : -22), ...paperBump });
    return [edge, edge, topBottom, topBottom, face, back];
  }, [fiberTexture, index, texture]);

  useEffect(() => () => {
    texture.dispose();
    materials.forEach((material) => material.dispose());
  }, [materials, texture]);

  useFrame((_, delta) => {
    if (!group.current) return;
    const isHovered = hoverIndex === index;
    const sideShift = hoverIndex === index - 1 ? -0.095 : hoverIndex === index + 1 ? 0.095 : 0;
    const burst = transitioning ? Math.sin(Math.PI * clamp01((performance.now() - transitionStart.current) / 860)) : 0;

    target.set(
      x + sideShift + seed.x * burst,
      BASE_Y + height / 2 + (isHovered ? 0.09 : 0) + (pulling ? 0.12 : 0) + seed.y * burst,
      0.1 + (isHovered ? 0.38 : 0) + (pulling ? 0.78 : 0) + seed.z * burst,
    );

    group.current.position.lerp(target, 1 - Math.exp(-delta * 8.5));
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, (isHovered || pulling ? -0.24 : -0.025) + seed.r * burst, 1 - Math.exp(-delta * 7.5));
    group.current.rotation.z = THREE.MathUtils.lerp(group.current.rotation.z, lean + (isHovered ? -0.012 : 0) + seed.r * 0.05 * burst, 1 - Math.exp(-delta * 7));
  });

  const transitionStart = useRef(0);
  useEffect(() => {
    transitionStart.current = performance.now();
  }, [transitionKey]);

  return (
    <group
      ref={group}
      position={[x, BASE_Y + height / 2, 0.1]}
      rotation={[0, -0.025, lean]}
      onPointerOver={(event) => {
        event.stopPropagation();
        onHover({ book, x: event.clientX, y: event.clientY });
      }}
      onPointerOut={(event) => {
        event.stopPropagation();
        onHover(null);
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (!dragMovedRef.current) onSelect(book);
      }}
    >
      <mesh castShadow receiveShadow material={materials}>
        <boxGeometry args={[thickness, height, 0.58]} />
      </mesh>
    </group>
  );
}

function PaperFiberTransition({ transitionKey }: { transitionKey: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const [visible, setVisible] = useState(true);
  const startedAt = useRef(performance.now());
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const fibers = useMemo(() => Array.from({ length: 110 }, (_, index) => {
    const a = hashString(`${transitionKey}-a-${index}`);
    const b = hashString(`${transitionKey}-b-${index}`);
    const c = hashString(`${transitionKey}-c-${index}`);
    const d = hashString(`${transitionKey}-d-${index}`);
    return {
      x: -3.8 + a * 7.6,
      y: -0.95 + b * 2.1,
      z: 0.2 + c * 0.7,
      dx: (a - 0.5) * 2.2,
      dy: 0.55 + b * 1.15,
      dz: 0.3 + c * 0.9,
      rz: (d - 0.5) * 3.6,
      paper: index % TAG_PAPERS.length,
    };
  }), [transitionKey]);

  useEffect(() => {
    startedAt.current = performance.now();
    setVisible(true);
    if (!meshRef.current) return;
    fibers.forEach((fiber, index) => {
      meshRef.current!.setColorAt(index, new THREE.Color(TAG_PAPERS[fiber.paper].paper));
    });
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [fibers]);

  useFrame(() => {
    if (!meshRef.current) return;
    const t = Math.min(1, (performance.now() - startedAt.current) / 860);
    if (t >= 1) {
      setVisible(false);
      return;
    }
    const ease = Math.sin(Math.PI * t);
    fibers.forEach((fiber, index) => {
      dummy.position.set(fiber.x + fiber.dx * t, fiber.y + fiber.dy * ease, fiber.z + fiber.dz * ease);
      dummy.rotation.set(0.2 * ease, 0.35 * ease, fiber.rz * ease);
      dummy.scale.setScalar(Math.max(0.001, 1 - t * 0.72));
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(index, dummy.matrix);
    });
    meshRef.current.instanceMatrix.needsUpdate = true;
    (meshRef.current.material as THREE.MeshBasicMaterial).opacity = 0.72 * (1 - t);
  });

  if (!visible) return null;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, fibers.length]} frustumCulled={false}>
      <planeGeometry args={[0.018, 0.13]} />
      <meshBasicMaterial transparent opacity={0.72} side={THREE.DoubleSide} vertexColors />
    </instancedMesh>
  );
}

export default function BookshelfScene({
  books,
  hover,
  onHover,
  pullingSlug,
  transitionKey,
  transitioning,
  onSelect,
}: {
  books: BookRecord[];
  hover: ShelfHover;
  onHover: (hover: ShelfHover) => void;
  pullingSlug: string | null;
  transitionKey: number;
  transitioning: boolean;
  onSelect: (book: BookRecord) => void;
}) {
  const [materials] = useState(createShelfMaterials);
  const fiberTexture = useMemo(makePaperFiberTexture, []);
  const hoverIndex = hover ? books.findIndex((book) => book.slug === hover.book.slug) : null;
  const rowRef = useRef<THREE.Group>(null);

  const drag = useRef(false);
  const dragMovedRef = useRef(false);
  const dragStartX = useRef(0);
  const dragStartTarget = useRef(0);
  const dragTarget = useRef(0);
  const dragCurrent = useRef(0);
  const dragVelocity = useRef(0);
  const lastPointerTime = useRef(0);

  const layout = useMemo(() => {
    let cursor = 0;
    const items = books.map((book, index) => {
      const h1 = hashString(`${book.slug}-thickness`);
      const h2 = hashString(`${book.slug}-height`);
      const thickness = 0.31 + h1 * 0.17;
      const height = 2.34 + h2 * 0.72;
      const gap = 0.035 + hashString(`${book.slug}-gap`) * 0.055;
      const lean = index === 5 ? 0.075 : index === 11 ? -0.055 : 0;
      const item = { book, index, thickness, height, lean, x: cursor + thickness / 2 };
      cursor += thickness + gap;
      return item;
    });
    const width = Math.max(1, cursor);
    items.forEach((item) => { item.x -= width / 2; });
    return items;
  }, [books]);

  useEffect(() => () => {
    fiberTexture.dispose();
    Object.values(materials).forEach((material) => material.dispose());
  }, [fiberTexture, materials]);

  const beginDrag = (event: ThreeEvent<PointerEvent>) => {
    if (event.button !== 0) return;
    drag.current = true;
    dragMovedRef.current = false;
    dragStartX.current = event.clientX;
    dragStartTarget.current = dragTarget.current;
    lastPointerTime.current = event.timeStamp;
    (event.target as Element).setPointerCapture?.(event.nativeEvent.pointerId);
  };

  const moveDrag = (event: ThreeEvent<PointerEvent>) => {
    if (!drag.current) return;
    const deltaX = event.clientX - dragStartX.current;
    if (Math.abs(deltaX) > 4) dragMovedRef.current = true;
    const next = THREE.MathUtils.clamp(dragStartTarget.current + deltaX / 170, -MAX_DRAG, MAX_DRAG);
    const seconds = Math.max(0.012, (event.timeStamp - lastPointerTime.current) / 1000);
    dragVelocity.current = THREE.MathUtils.clamp((next - dragTarget.current) / seconds, -4, 4);
    dragTarget.current = next;
    lastPointerTime.current = event.timeStamp;
  };

  const endDrag = (event: ThreeEvent<PointerEvent>) => {
    if (!drag.current) return;
    drag.current = false;
    (event.target as Element).releasePointerCapture?.(event.nativeEvent.pointerId);
  };

  useFrame((state, delta) => {
    if (!drag.current) {
      let next = dragTarget.current + dragVelocity.current * delta;
      next = THREE.MathUtils.clamp(next, -MAX_DRAG, MAX_DRAG);
      if (next === -MAX_DRAG || next === MAX_DRAG) dragVelocity.current = 0;
      dragTarget.current = next;
      dragVelocity.current *= Math.exp(-delta * 4.5);
    }
    dragCurrent.current += (dragTarget.current - dragCurrent.current) * (1 - Math.exp(-delta * 7.2));
    if (rowRef.current) rowRef.current.position.x = dragCurrent.current;
    state.camera.position.x = dragCurrent.current * 0.045;
    state.camera.lookAt(dragCurrent.current * 0.12, -0.48, 0.2);
  });

  return (
    <>
      <color attach="background" args={['#F2F2F2']} />
      <fog attach="fog" args={['#F2F2F2', 18, 34]} />
      <hemisphereLight args={[0xffffff, 0xdde1e6, 0.88]} />
      <directionalLight
        position={[5.5, 9, 8]}
        intensity={1.58}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={8}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-7, 4, -4]} intensity={0.42} color={0xdfe7ff} />
      <pointLight position={[0, 4, 8]} intensity={22} distance={28} decay={1.8} color={0xffffff} />

      <ShelfEdge materials={materials} />
      <PaperFiberTransition transitionKey={transitionKey} />

      <group
        ref={rowRef}
        onPointerDown={beginDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {layout.map((item) => (
          <SpineBook
            key={item.book.slug}
            book={item.book}
            index={item.index}
            x={item.x}
            thickness={item.thickness}
            height={item.height}
            lean={item.lean}
            hoverIndex={hoverIndex}
            pulling={pullingSlug === item.book.slug}
            transitionKey={transitionKey}
            transitioning={transitioning}
            dragMovedRef={dragMovedRef}
            onHover={onHover}
            onSelect={onSelect}
            fiberTexture={fiberTexture}
          />
        ))}
      </group>
    </>
  );
}

export function BookshelfCanvas(props: Parameters<typeof BookshelfScene>[0]) {
  return (
    <div className="rack-scene bookshelf-scene" aria-label="Interactive bookshelf of archived books">
      <Canvas
        className="bookshelf-canvas"
        shadows
        dpr={[1, 1.8]}
        camera={{ position: [0, -0.12, 8.45], fov: 36, rotation: [0, 0, -0.025] }}
        gl={{ antialias: true }}
        style={{ background: '#F2F2F2', touchAction: 'pan-y' }}
      >
        <ShelfEnvironment />
        <BookshelfScene {...props} />
      </Canvas>
    </div>
  );
}
