// MARGIN · 3D Archive Rail —— 严格复刻「干洗旋转衣架」动效
// 椭圆双轨 + 黑色连接件 + 立柱 + 金属挂钩/三角衣架 + 竖版吊牌
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject, type ReactNode } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { FragmentRecord } from '../data/fragments';
import type { Palette } from '../lib/color';
import { PALETTE } from '../three/palette';
import { disposeTagMaterials, makeTagMaterials, TAG_H, TAG_W } from '../three/cardTexture';

/* ---------------- 几何常量 ---------------- */
const SLOTS = 8;
const STEP = (Math.PI * 2) / SLOTS;
const ELLIPSE_A = 7.0;       // 正圆半径（旋转对称，构图恒定）
const ELLIPSE_B = 7.0;       // 正圆半径（与 A 相等 = 正圆）
const RAIL_Y = 2.15;         // 上轨高度（下移增加呼吸感）
const RAIL_DROP = 0.34;      // 双轨垂直间距
const RAIL_TUBE = 0.075;     // 轨道钢管半径
const FLOOR_Y = -2.7;
const AUTO_SPEED = 0.11;     // 视频里的匀速慢转
const HOOK_R = 0.16;         // 挂钩半径

type RackCarouselProps = {
  fragments: FragmentRecord[];
  selectedId: string | null;
  palette: Palette;
  placeholderText?: string;
  onSelect: (fragment: FragmentRecord) => void;
  fallback?: ReactNode;
};

/* ---------------- 材质 ---------------- */
function useMetalMaterials() {
  const materials = useMemo(() => {
    const chrome = new THREE.MeshStandardMaterial({
      color: PALETTE.metal, metalness: 1, roughness: 0.16, envMapIntensity: 1.5,
    });
    const rail = new THREE.MeshStandardMaterial({
      color: '#B9BDC0', metalness: 0.95, roughness: 0.2, envMapIntensity: 1.6,
    });
    const black = new THREE.MeshStandardMaterial({
      color: PALETTE.connector, metalness: 0.55, roughness: 0.48, envMapIntensity: 0.7,
    });
    return { chrome, rail, black };
  }, []);

  useEffect(
    () => () => {
      materials.chrome.dispose();
      materials.rail.dispose();
      materials.black.dispose();
    },
    [materials],
  );

  return materials;
}

/* ---------------- 椭圆轨道 ---------------- */
function makeEllipseCurve(y: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.sin(a) * ELLIPSE_A, y, Math.cos(a) * ELLIPSE_B));
  }
  return new THREE.CatmullRomCurve3(pts, true);
}

/* 连接件与立柱 */
function RailPillars({ materials }: { materials: ReturnType<typeof useMetalMaterials> }) {
  const { chrome, black } = materials;
  return (
    <group>
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        return (
          <mesh
            key={i}
            material={black}
            position={[Math.sin(a) * ELLIPSE_A, RAIL_Y - RAIL_DROP / 2, Math.cos(a) * ELLIPSE_B]}
            rotation={[0, a, 0]}
            castShadow
          >
            <boxGeometry args={[0.36, RAIL_DROP + RAIL_TUBE * 2 + 0.14, 0.19]} />
          </mesh>
        );
      })}
      {[
        [ELLIPSE_A * 0.72, ELLIPSE_B * 0.72],
        [-ELLIPSE_A * 0.72, ELLIPSE_B * 0.72],
        [ELLIPSE_A * 0.72, -ELLIPSE_B * 0.72],
        [-ELLIPSE_A * 0.72, -ELLIPSE_B * 0.72],
      ].map(([x, z], i) => (
        <group key={i}>
          <mesh material={chrome} position={[x, RAIL_Y + 5.4, z]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 11.2, 12]} />
          </mesh>
          <mesh
            material={chrome}
            position={[x * 0.9, RAIL_Y + 0.05, z * 0.9]}
            rotation={[0, Math.atan2(x, z), Math.PI / 2]}
          >
            <cylinderGeometry args={[0.035, 0.035, 0.7, 10]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ---------------- 金属衣架：挂钩 + 三角架 ---------------- */
function HangerWire({ materials }: { materials: ReturnType<typeof useMetalMaterials> }) {
  const { chrome } = materials;
  const triHalf = 0.82;
  const triTop = -0.5;
  const triBottom = -1.12;
  const slopeLen = Math.hypot(triHalf, triBottom - triTop);
  const slopeAngle = Math.atan2(triHalf, triBottom - triTop);

  return (
    <group>
      {/* 挂钩：圆环勾住上轨 */}
      <mesh material={chrome} rotation={[0, Math.PI / 2, Math.PI * 0.12]}>
        <torusGeometry args={[HOOK_R, 0.028, 10, 28, Math.PI * 1.62]} />
      </mesh>
      {/* 钩尾短竖线 */}
      <mesh material={chrome} position={[0.05, -0.3, 0]}>
        <cylinderGeometry args={[0.024, 0.024, 0.34, 8]} />
      </mesh>
      {/* 三角架两腰 */}
      <mesh material={chrome} position={[-triHalf / 2 - 0.05, (triTop + triBottom) / 2, 0]} rotation={[0, 0, -slopeAngle]} castShadow>
        <cylinderGeometry args={[0.024, 0.024, slopeLen, 8]} />
      </mesh>
      <mesh material={chrome} position={[triHalf / 2 + 0.05, (triTop + triBottom) / 2, 0]} rotation={[0, 0, slopeAngle]} castShadow>
        <cylinderGeometry args={[0.024, 0.024, slopeLen, 8]} />
      </mesh>
      {/* 三角底边横杆 */}
      <mesh material={chrome} position={[0, triBottom, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.026, 0.026, triHalf * 2 + 0.1, 8]} />
      </mesh>
      {/* 底边两个挂夹 */}
      {[-0.62, 0.62].map((x, i) => (
        <mesh key={i} material={chrome} position={[x, triBottom - 0.07, 0]}>
          <boxGeometry args={[0.09, 0.14, 0.05]} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------------- 单个吊牌槽位 ---------------- */
type SlotProps = {
  angle: number;
  slotIndex: number;
  fragment: FragmentRecord | null;
  placeholderText?: string;
  materials: ReturnType<typeof useMetalMaterials>;
  palette: Palette;
  focused: boolean;
  dragGuard: MutableRefObject<{ movedAt: number }>;
  onSelect?: (fragment: FragmentRecord) => void;
};

function Slot({ angle, slotIndex, fragment, placeholderText, materials, palette, focused, dragGuard, onSelect }: SlotProps) {
  const swayRef = useRef<THREE.Group>(null);
  const st = useRef({ swayX: 0, swayZ: 0, focusScale: 1 });
  const focusPos = useMemo(() => new THREE.Vector3(), []);

  const x = Math.sin(angle) * ELLIPSE_A;
  const z = Math.cos(angle) * ELLIPSE_B;

  const tagRecord = useMemo<FragmentRecord | null>(() => {
    if (fragment) return fragment;
    if (!placeholderText) return null;
    return {
      id: `pending-${slotIndex + 1}`,
      type: 'Highlight',
      body: placeholderText,
      annotation: '',
      book: '—',
      author: '—',
      date: '—',
      locator: '—',
      tags: [],
      relatedIds: [],
      variant: 'fold',
    };
  }, [fragment, placeholderText, slotIndex]);

  const tagMaterials = useMemo(
    () => (tagRecord ? makeTagMaterials(tagRecord, slotIndex, palette) : null),
    [tagRecord, slotIndex, palette],
  );

  useEffect(
    () => () => {
      disposeTagMaterials(tagMaterials);
    },
    [tagMaterials],
  );

  useFrame(({ clock }) => {
    const g = swayRef.current;
    if (!g) return;
    const rig = g.parent as THREE.Group | null;
    const vel = (rig?.userData.vel as number) ?? 0;
    const t = clock.getElapsedTime();

    const lean = THREE.MathUtils.clamp(vel * 0.55, -0.24, 0.24);
    const idleX = Math.sin(t * 1.05 + slotIndex * 1.73) * 0.028;
    const idleZ = Math.sin(t * 0.85 + slotIndex * 2.31) * 0.02;

    st.current.swayX = THREE.MathUtils.lerp(st.current.swayX, lean + idleX, 0.06);
    st.current.swayZ = THREE.MathUtils.lerp(st.current.swayZ, idleZ, 0.06);
    g.rotation.x = st.current.swayX;
    g.rotation.z = st.current.swayZ;

    // 聚焦：吊牌向镜头前移并放大（视频 00:12 动作）
    st.current.focusScale = THREE.MathUtils.lerp(st.current.focusScale, focused ? 1.3 : 1, 0.07);
    if (focused) focusPos.set(x * 0.16, RAIL_Y + 0.1, z + 2.6);
    else focusPos.set(x, RAIL_Y, z);
    g.position.lerp(focusPos, 0.06);
    g.scale.setScalar(st.current.focusScale);
  });

  return (
    <group ref={swayRef} position={[x, RAIL_Y, z]}>
      <group rotation={[0, angle, 0]}>
        <HangerWire materials={materials} />
        {tagMaterials && (
          <group
            position={[0, -1.16 - TAG_H / 2 + 0.06, 0]}
            onClick={
              fragment
                ? (e) => {
                    e.stopPropagation();
                    // Ignore the click that ends a drag gesture.
                    if (performance.now() - dragGuard.current.movedAt < 280) return;
                    onSelect?.(fragment);
                  }
                : undefined
            }
          >
            <mesh material={tagMaterials} castShadow receiveShadow>
              <boxGeometry args={[TAG_W, TAG_H, 0.06]} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

/* ---------------- 旋转总成 ---------------- */
function RackRig({ fragments, selectedId, palette, placeholderText, onSelect }: RackCarouselProps) {
  const materials = useMetalMaterials();
  const rigRef = useRef<THREE.Group>(null);
  const dragGuard = useRef({ movedAt: 0 });
  const spin = useRef({
    angle: 0, vel: AUTO_SPEED, pressed: false, dragging: false,
    lastX: 0, downX: 0, pointerId: -1,
  });
  const reducedMotion = useMemo(() => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    const endDrag = () => {
      const s = spin.current;
      if (s.dragging) dragGuard.current.movedAt = performance.now();
      s.pressed = false;
      s.dragging = false;
      s.pointerId = -1;
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('blur', endDrag);
    return () => {
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('blur', endDrag);
    };
  }, []);

  const railCurves = useMemo(
    () => ({ upper: makeEllipseCurve(RAIL_Y), lower: makeEllipseCurve(RAIL_Y - RAIL_DROP) }),
    [],
  );

  useFrame((_, delta) => {
    const rig = rigRef.current;
    if (!rig) return;
    const s = spin.current;
    const targetSpeed = reducedMotion ? 0 : AUTO_SPEED;
    if (!s.dragging) {
      s.vel = THREE.MathUtils.lerp(s.vel, targetSpeed, 0.012);
    }
    s.angle += s.vel * delta;
    rig.rotation.y = s.angle;
    rig.userData.vel = s.vel;
  });

  const frags = fragments.slice(0, SLOTS);

  return (
    <group
      ref={rigRef}
      onPointerDown={(e) => {
        // 只记录起点，不立即 setPointerCapture——R3F 会把指针捕获到本组，
        // 导致吊牌的 onClick 永远收不到。确认是拖拽后再捕获。
        const s = spin.current;
        s.pressed = true;
        s.lastX = e.clientX;
        s.downX = e.clientX;
        s.pointerId = e.pointerId;
      }}
      onPointerMove={(e) => {
        const s = spin.current;
        if (!s.pressed && !s.dragging) return;
        if (!s.dragging) {
          if (Math.abs(e.clientX - s.downX) < 6) return;
          s.dragging = true;
          s.lastX = e.clientX;
          (e.target as Element).setPointerCapture?.(e.pointerId);
          dragGuard.current.movedAt = performance.now();
          return;
        }
        dragGuard.current.movedAt = performance.now();
        const dx = e.clientX - s.lastX;
        s.lastX = e.clientX;
        s.angle += dx * 0.0042;
        s.vel = THREE.MathUtils.clamp(dx * 0.11, -2.4, 2.4);
      }}
      onPointerUp={(e) => {
        if (spin.current.pointerId !== e.pointerId) return;
        if (spin.current.dragging) dragGuard.current.movedAt = performance.now();
        spin.current.pressed = false;
        spin.current.dragging = false;
        spin.current.pointerId = -1;
      }}
      onPointerCancel={(e) => {
        if (spin.current.pointerId !== e.pointerId) return;
        spin.current.pressed = false;
        spin.current.dragging = false;
        spin.current.pointerId = -1;
      }}
    >
      {/* 双轨 */}
      <mesh material={materials.rail} castShadow>
        <tubeGeometry args={[railCurves.upper, 160, RAIL_TUBE, 14, true]} />
      </mesh>
      <mesh material={materials.rail} castShadow>
        <tubeGeometry args={[railCurves.lower, 160, RAIL_TUBE * 0.92, 14, true]} />
      </mesh>

      <RailPillars materials={materials} />

      {Array.from({ length: SLOTS }, (_, i) => (
        <Slot
          key={i}
          angle={-Math.PI / 2 + i * STEP}
          slotIndex={i}
          fragment={frags[i] ?? null}
          placeholderText={placeholderText}
          materials={materials}
          palette={palette}
          focused={!!frags[i] && frags[i].id === selectedId}
          dragGuard={dragGuard}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}

/* ---------------- 场景 ---------------- */
/**
 * Keeps the whole rack framed on tall/narrow screens. The vertical FOV is fixed, so on a
 * phone the horizontal view shrinks and the rack used to be cropped. Back the camera off
 * as the aspect ratio narrows and lift it a little so the rack sits below the headline.
 */
function ResponsiveFraming() {
  const { camera, size } = useThree();
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const k = Math.min(1, Math.max(0.64, aspect / 1.5));
    camera.position.z = 17.1 / k;
    camera.position.y = 1.2 + (1 - k) * 4;
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

function RackScene(props: RackCarouselProps) {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new RoomEnvironment();
    const envTexture = pmrem.fromScene(envScene, 0.06).texture;
    scene.environment = envTexture;
    return () => {
      scene.environment = null;
      envTexture.dispose();
      pmrem.dispose();
      envScene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose?.();
        const material = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((item) => item.dispose?.());
        else material?.dispose?.();
      });
    };
  }, [gl, scene]);

  return (
    <>
      <color attach="background" args={['#F2F2F2']} />
      <fog attach="fog" args={[PALETTE.bg, 20, 46]} />

      {/* 摄影棚布光 */}
      <hemisphereLight args={[0xfffbf2, 0xe8e0cf, 0.85]} />
      <directionalLight
        position={[6.5, 11, 8]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={12}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0004}
      />
      <directionalLight position={[-8, 5, -6]} intensity={0.45} color={0xdfe8f0} />
      <pointLight position={[0, 6, 10]} intensity={26} distance={30} decay={1.8} color={0xfff4e0} />

      {/* 地面 */}
      <mesh position={[0, FLOOR_Y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial color={PALETTE.bgDeep} roughness={0.96} metalness={0} />
      </mesh>
      <mesh position={[0, FLOOR_Y + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <shadowMaterial opacity={0.16} color={0x747B85} />
      </mesh>

      <ResponsiveFraming />
      <RackRig {...props} />
    </>
  );
}

/* ---------------- 导出 ---------------- */
export function RackCarousel(props: RackCarouselProps) {
  return (
    <Canvas
      shadows
      className="rack-canvas"
      dpr={[1, 1.8]}
      camera={{ position: [-0.9, 1.2, 17.1], fov: 36, rotation: [0, 0, -0.2862] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      fallback={props.fallback}
      style={{ background: PALETTE.bg, touchAction: 'pan-y' }}
    >
      <RackScene {...props} />
    </Canvas>
  );
}
