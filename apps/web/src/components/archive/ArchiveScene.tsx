import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PALETTE } from '../../three/palette';
import type { BookRecord } from '../../data/books';

const BOOK_W = 2.62;
const BOOK_H = 3.58;
const BOOK_D = 0.34;

/* 材质基准复制自原 RackCarousel.tsx：枪灰 / 镀铬 / 橘色阳极金属。 */
function createDetailMaterials(book: BookRecord) {
  const chrome = new THREE.MeshStandardMaterial({
    color: PALETTE.metal,
    metalness: 1,
    roughness: 0.15,
    envMapIntensity: 1.25,
  });

  const gunmetal = new THREE.MeshStandardMaterial({
    color: PALETTE.metalDark,
    metalness: 0.9,
    roughness: 0.3,
    envMapIntensity: 1.1,
  });

  const orangeMetal = new THREE.MeshStandardMaterial({
    color: PALETTE.rail,
    metalness: 0.95,
    roughness: 0.16,
    envMapIntensity: 2.1,
  });

  const accent = new THREE.MeshStandardMaterial({
    color: book.accent,
    metalness: book.accent === PALETTE.rail ? 0.95 : 0.35,
    roughness: book.accent === PALETTE.rail ? 0.18 : 0.36,
    envMapIntensity: book.accent === PALETTE.rail ? 2.0 : 0.9,
  });

  return { chrome, gunmetal, orangeMetal, accent };
}

type DetailMaterials = ReturnType<typeof createDetailMaterials>;

function makeCoverTexture(book: BookRecord): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 880;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = book.accent;
  ctx.fillRect(0, 0, 36, canvas.height);

  ctx.strokeStyle = PALETTE.ink;
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 2;
  ctx.strokeRect(82, 76, 470, 726);
  ctx.globalAlpha = 1;

  const words = book.title.toUpperCase().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  ctx.font = '700 54px "Bodoni Moda", Georgia, serif';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width > 390 && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 54px "Bodoni Moda", Georgia, serif';
  lines.slice(0, 4).forEach((line, index) => {
    ctx.fillText(line, 104, 128 + index * 62, 390);
  });

  ctx.font = 'italic 400 27px "Bodoni Moda", Georgia, serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(book.author, 104, 390, 380);

  ctx.font = '700 15px "IBM Plex Mono", monospace';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(`${book.status.toUpperCase()} / ${book.totalPages} PAGES`, 104, 706);

  ctx.fillStyle = book.accent;
  ctx.fillRect(104, 744, 96, 8);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(208, 744, 28, 8);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function DetailEnvironment() {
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

function ExhibitionBook({
  book,
  materials,
}: {
  book: BookRecord;
  materials: DetailMaterials;
}) {
  const group = useRef<THREE.Group>(null);
  const coverTexture = useMemo(() => makeCoverTexture(book), [book]);

  useEffect(() => () => coverTexture.dispose(), [coverTexture]);

  useFrame((state, delta) => {
    if (!group.current) return;
    const targetY = -0.24 + state.pointer.x * 0.18;
    const targetX = state.pointer.y * 0.035;
    group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, targetY, 1 - Math.exp(-delta * 5));
    group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, targetX, 1 - Math.exp(-delta * 5));
  });

  return (
    <group ref={group} position={[-1.05, 0.42, 0.2]} rotation={[-0.02, -0.24, -0.012]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[BOOK_W, BOOK_H, BOOK_D]} />
        <meshStandardMaterial map={coverTexture} roughness={0.7} metalness={0.02} />
      </mesh>

      <mesh
        position={[-BOOK_W / 2 - 0.035, 0, 0]}
        castShadow
        material={materials.accent}
      >
        <boxGeometry args={[0.1, BOOK_H + 0.04, BOOK_D + 0.08]} />
      </mesh>

      <mesh
        position={[BOOK_W / 2 - 0.02, 0, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.12, BOOK_H - 0.18, BOOK_D - 0.06]} />
        <meshStandardMaterial color="#EEF0F3" roughness={0.88} metalness={0} />
      </mesh>

      {Array.from({ length: 9 }, (_, index) => (
        <mesh
          key={index}
          position={[BOOK_W / 2 + 0.045, -BOOK_H / 2 + 0.28 + index * 0.34, 0]}
          material={materials.chrome}
        >
          <boxGeometry args={[0.012, 0.012, BOOK_D - 0.1]} />
        </mesh>
      ))}

      <mesh position={[BOOK_W / 2 - 0.2, BOOK_H / 2 + 0.12, 0.02]} material={materials.orangeMetal} castShadow>
        <boxGeometry args={[0.1, 0.42, 0.045]} />
      </mesh>
    </group>
  );
}

function DetailSceneContent({ book }: { book: BookRecord }) {
  const materials = useMemo(() => createDetailMaterials(book), [book]);

  useEffect(() => () => {
    Object.values(materials).forEach((material) => material.dispose());
  }, [materials]);

  return (
    <>
      <color attach="background" args={['#F2F2F2']} />
      <fog attach="fog" args={['#F2F2F2', 18, 36]} />
      <hemisphereLight args={[0xffffff, 0xdde1e6, 0.88]} />
      <directionalLight
        position={[5.5, 8.5, 7.5]}
        intensity={1.55}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={7}
        shadow-camera-bottom={-5}
        shadow-bias={-0.00035}
      />
      <directionalLight position={[-6, 4, -5]} intensity={0.38} color={0xdfe7ff} />
      <pointLight position={[0, 4.5, 7]} intensity={20} distance={24} decay={1.8} color={0xffffff} />

      <mesh position={[0, -1.42, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial color="#E7E9EC" roughness={0.96} metalness={0} />
      </mesh>
      <mesh position={[0, -1.415, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <shadowMaterial opacity={0.16} color={0x747B85} />
      </mesh>

      <mesh position={[-1.05, -1.31, 0.2]} castShadow receiveShadow material={materials.gunmetal}>
        <boxGeometry args={[3.25, 0.16, 1.1]} />
      </mesh>
      <mesh position={[-1.05, -1.19, 0.78]} castShadow material={materials.chrome}>
        <boxGeometry args={[3.42, 0.08, 0.08]} />
      </mesh>

      <ExhibitionBook book={book} materials={materials} />
    </>
  );
}

export default function ArchiveScene({ book }: { book: BookRecord }) {
  return (
    <div className="rack-scene book-detail-scene" aria-label={`${book.title} exhibition detail`}>
      <Canvas
        className="book-detail-canvas"
        shadows
        dpr={[1, 1.8]}
        camera={{ position: [-0.35, 0.35, 8.2], fov: 36, rotation: [0, 0, -0.035] }}
        gl={{ antialias: true }}
        style={{ background: '#F2F2F2', touchAction: 'pan-y' }}
      >
        <DetailEnvironment />
        <DetailSceneContent book={book} />
      </Canvas>
    </div>
  );
}
