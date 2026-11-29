import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

/** Same schema as ThreatMapper: actors, malware, ATT&CK techniques, CVEs, IOCs, OTX pulses. Synthetic data. */
export const KG_TYPES = [
  { label: 'Threat actor', color: '#FF5A70', n: 7, size: 0.2 },
  { label: 'Malware', color: '#8758FF', n: 10, size: 0.16 },
  { label: 'ATT&CK technique', color: '#3478F6', n: 12, size: 0.11 },
  { label: 'CVE', color: '#FF963B', n: 8, size: 0.11 },
  { label: 'IOC', color: '#13B89A', n: 14, size: 0.09 },
  { label: 'OTX pulse', color: '#28BCE8', n: 7, size: 0.12 },
]

interface KNode {
  t: number
  p: THREE.Vector3
}

function buildGraph() {
  let s = 42
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const dirs = KG_TYPES.map((_, i) => {
    const phi = Math.acos(1 - (2 * (i + 0.5)) / KG_TYPES.length)
    const th = Math.PI * (1 + Math.sqrt(5)) * i
    return new THREE.Vector3(Math.cos(th) * Math.sin(phi), Math.sin(th) * Math.sin(phi), Math.cos(phi))
  })
  const nodes: KNode[] = []
  const byType: number[][] = KG_TYPES.map(() => [])
  KG_TYPES.forEach((t, ti) => {
    for (let i = 0; i < t.n; i++) {
      const p = dirs[ti].clone().multiplyScalar(2.2).add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.9))
      byType[ti].push(nodes.length)
      nodes.push({ t: ti, p })
    }
  })
  const pick = (arr: number[]) => arr[Math.floor(rnd() * arr.length)]
  const edges: [number, number][] = []
  byType[0].forEach((a) => {
    edges.push([a, pick(byType[1])], [a, pick(byType[1])], [a, pick(byType[2])], [a, pick(byType[2])])
  })
  byType[1].forEach((m) => edges.push([m, pick(byType[3])]))
  byType[4].forEach((i) => edges.push([i, pick(byType[1])]))
  byType[5].forEach((p) => edges.push([p, pick(byType[0])], [p, pick(byType[0])]))
  // A few relaxation passes so clusters interleave organically.
  for (let it = 0; it < 80; it++) {
    for (const [a, b] of edges) {
      const d = nodes[b].p.clone().sub(nodes[a].p)
      const len = d.length() || 0.001
      const f = (len - 1.6) * 0.02
      d.multiplyScalar(f / len)
      nodes[a].p.add(d)
      nodes[b].p.sub(d)
    }
    for (let i = 0; i < nodes.length; i++)
      for (let j = i + 1; j < nodes.length; j++) {
        const d = nodes[i].p.clone().sub(nodes[j].p)
        const l2 = d.lengthSq() + 0.01
        if (l2 > 2.5) continue
        d.multiplyScalar(0.02 / l2)
        nodes[i].p.add(d)
        nodes[j].p.sub(d)
      }
  }
  return { nodes, edges }
}

function Controls({ interactive }: { interactive: boolean }) {
  const { camera, gl } = useThree()
  const ctl = useRef<OrbitControls | null>(null)
  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement)
    c.enableZoom = false
    c.enablePan = false
    c.enableDamping = true
    c.dampingFactor = 0.08
    c.autoRotate = true
    c.autoRotateSpeed = 0.7
    c.enableRotate = interactive
    ctl.current = c
    if (!interactive) gl.domElement.style.touchAction = 'pan-y'
    return () => c.dispose()
  }, [camera, gl, interactive])
  useFrame(() => ctl.current?.update())
  return null
}

function Graph({ onHover }: { onHover: (info: { label: string; color: string; degree: number } | null) => void }) {
  const { nodes, edges } = useMemo(buildGraph, [])
  const mesh = useRef<THREE.InstancedMesh>(null)
  const hovered = useRef<number | null>(null)
  const scales = useRef(new Float32Array(nodes.length).fill(1))
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const degree = useMemo(() => {
    const d = new Array(nodes.length).fill(0)
    edges.forEach(([a, b]) => {
      d[a]++
      d[b]++
    })
    return d
  }, [nodes, edges])

  const baseGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(edges.length * 6)
    edges.forEach(([a, b], i) => {
      pos.set([nodes[a].p.x, nodes[a].p.y, nodes[a].p.z, nodes[b].p.x, nodes[b].p.y, nodes[b].p.z], i * 6)
    })
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [nodes, edges])

  const hiGeo = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(edges.length * 6), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(edges.length * 6), 3))
    g.setDrawRange(0, 0)
    return g
  }, [edges])

  useLayoutEffect(() => {
    const m = mesh.current
    if (!m) return
    const c = new THREE.Color()
    nodes.forEach((n, i) => {
      dummy.position.copy(n.p)
      dummy.scale.setScalar(KG_TYPES[n.t].size)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
      m.setColorAt(i, c.set(KG_TYPES[n.t].color))
    })
    m.instanceMatrix.needsUpdate = true
    if (m.instanceColor) m.instanceColor.needsUpdate = true
  }, [nodes, dummy])

  const setHover = (i: number | null) => {
    if (hovered.current === i) return
    hovered.current = i
    const pos = hiGeo.getAttribute('position') as THREE.BufferAttribute
    const col = hiGeo.getAttribute('color') as THREE.BufferAttribute
    let k = 0
    if (i !== null) {
      const c = new THREE.Color(KG_TYPES[nodes[i].t].color)
      edges.forEach(([a, b]) => {
        if (a !== i && b !== i) return
        pos.setXYZ(k * 2, nodes[a].p.x, nodes[a].p.y, nodes[a].p.z)
        pos.setXYZ(k * 2 + 1, nodes[b].p.x, nodes[b].p.y, nodes[b].p.z)
        col.setXYZ(k * 2, c.r, c.g, c.b)
        col.setXYZ(k * 2 + 1, c.r, c.g, c.b)
        k++
      })
      onHover({ label: KG_TYPES[nodes[i].t].label, color: KG_TYPES[nodes[i].t].color, degree: degree[i] })
    } else onHover(null)
    pos.needsUpdate = true
    col.needsUpdate = true
    hiGeo.setDrawRange(0, k * 2)
  }

  useFrame((_, dt) => {
    const m = mesh.current
    if (!m) return
    let dirty = false
    nodes.forEach((n, i) => {
      const target = hovered.current === i ? 1.9 : 1
      const cur = scales.current[i]
      if (Math.abs(target - cur) > 0.001) {
        scales.current[i] = cur + (target - cur) * Math.min(1, dt * 10)
        dummy.position.copy(n.p)
        dummy.scale.setScalar(KG_TYPES[n.t].size * scales.current[i])
        dummy.updateMatrix()
        m.setMatrixAt(i, dummy.matrix)
        dirty = true
      }
    })
    if (dirty) m.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      <lineSegments geometry={baseGeo}>
        <lineBasicMaterial color="#151515" transparent opacity={0.13} />
      </lineSegments>
      <lineSegments geometry={hiGeo}>
        <lineBasicMaterial vertexColors transparent opacity={0.95} />
      </lineSegments>
      <instancedMesh
        ref={mesh}
        args={[undefined, undefined, nodes.length]}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation()
          setHover(e.instanceId ?? null)
        }}
        onPointerOut={() => setHover(null)}
      >
        <icosahedronGeometry args={[1, 2]} />
        <meshLambertMaterial />
      </instancedMesh>
    </group>
  )
}

export default function KnowledgeGraph3D({
  active,
  interactive,
  onHover,
}: {
  active: boolean
  interactive: boolean
  onHover: (info: { label: string; color: string; degree: number } | null) => void
}) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.6, 8.2], fov: 42 }}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      aria-label="Interactive 3D knowledge graph"
    >
      <ambientLight intensity={1.6} />
      <directionalLight position={[3, 5, 6]} intensity={1.4} />
      <Controls interactive={interactive} />
      <Graph onHover={onHover} />
    </Canvas>
  )
}
