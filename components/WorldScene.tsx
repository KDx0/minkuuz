'use client'

import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, OrbitControls, RoundedBox } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'

/* Palette matched to the CSS mascot logo (.minku-logo), weathered for a
   street child who has been living rough — dustier, duller, grimy. */
const SKIN = '#e0b088'
const SKIN_2 = '#d6a67e'
const SKIN_DEEP = '#c6905f'
const HAIR = '#31231f'
const HAIR_LT = '#4a3833'
const HAIR_MD = '#392a26'
const BROW = '#3e2b26'
const IRIS = '#75472f'
const MOUTH = '#8a3e45'
const CLOTH = '#5a93ab'
const CLOTH_ARM = '#6b9fb5'
const PANTS = '#3a6188'
const SANDAL = '#cba24c'
/* Dirt / dust smudge tones layered over skin and clothes. */
const DUST = '#8a6a4c'
const GRIME = '#6f543c'

/* Head pivot sits at the neck; head children are authored around this value. */
const NECK = 1.15

function Minku({ clothing }: { clothing: boolean }) {
  const group = useRef<THREE.Group>(null)
  const head = useRef<THREE.Group>(null)
  const leftEye = useRef<THREE.Group>(null)
  const rightEye = useRef<THREE.Group>(null)
  const leftPupil = useRef<THREE.Group>(null)
  const rightPupil = useRef<THREE.Group>(null)
  const leftArm = useRef<THREE.Group>(null)
  const rightArm = useRef<THREE.Group>(null)
  const timing = useRef({ nextBlink: 2.4, blinkUntil: -1, nextWave: 5, waveUntil: -1 })
  const { pointer } = useThree()

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const tm = timing.current

    /* whole-body idle: breathing + gentle sway */
    if (group.current) {
      const breathe = 1 + Math.sin(t * 1.5) * 0.012
      group.current.position.y = -0.43 + Math.sin(t * 1.5) * 0.02
      group.current.rotation.z = -0.02 + Math.sin(t * 0.6) * 0.014
      group.current.scale.set(0.82, 0.82 * breathe, 0.82)
    }

    /* head tracks the cursor (pointer is already in normalized device coords),
       with a soft wandering idle. Wider range + faster easing so the head
       genuinely faces where the cursor is. */
    if (head.current) {
      const yaw = THREE.MathUtils.clamp(pointer.x * 0.5, -0.5, 0.5) + Math.sin(t * 0.32) * 0.03
      const pitch = THREE.MathUtils.clamp(-pointer.y * 0.22, -0.22, 0.22)
      head.current.rotation.y = THREE.MathUtils.lerp(head.current.rotation.y, yaw, 0.22)
      head.current.rotation.x = THREE.MathUtils.lerp(head.current.rotation.x, pitch, 0.22)
      head.current.rotation.z = Math.sin(t * 0.5) * 0.02
    }

    /* pupils track proportionally further so the gaze lands on the cursor */
    if (leftPupil.current && rightPupil.current) {
      const px = THREE.MathUtils.clamp(pointer.x * 0.05, -0.05, 0.05)
      const py = THREE.MathUtils.clamp(pointer.y * 0.03, -0.03, 0.03)
      for (const p of [leftPupil.current, rightPupil.current]) {
        p.position.x = THREE.MathUtils.lerp(p.position.x, px, 0.3)
        p.position.y = THREE.MathUtils.lerp(p.position.y, py, 0.3)
      }
    }

    /* natural blinking — sometimes a quick double blink */
    if (t >= tm.nextBlink) {
      tm.blinkUntil = t + 0.12
      tm.nextBlink = t + (Math.random() > 0.8 ? 0.34 : 2.4 + Math.random() * 4.5)
    }
    const lid = t < tm.blinkUntil ? 0.08 : 1
    if (leftEye.current) leftEye.current.scale.y = THREE.MathUtils.lerp(leftEye.current.scale.y, lid, 0.55)
    if (rightEye.current) rightEye.current.scale.y = THREE.MathUtils.lerp(rightEye.current.scale.y, lid, 0.55)

    /* periodic, well-timed wave hello */
    if (t >= tm.nextWave) {
      tm.waveUntil = t + 2.8
      tm.nextWave = t + 9 + Math.random() * 7
    }
    if (rightArm.current) {
      if (t < tm.waveUntil) {
        rightArm.current.rotation.z = THREE.MathUtils.lerp(rightArm.current.rotation.z, 2.05 + Math.sin(t * 9) * 0.3, 0.18)
        rightArm.current.rotation.x = THREE.MathUtils.lerp(rightArm.current.rotation.x, Math.sin(t * 9) * 0.12, 0.18)
      } else {
        rightArm.current.rotation.z = THREE.MathUtils.lerp(rightArm.current.rotation.z, 0.12, 0.08)
        rightArm.current.rotation.x = THREE.MathUtils.lerp(rightArm.current.rotation.x, 0, 0.08)
      }
    }
    if (leftArm.current) {
      leftArm.current.rotation.z = THREE.MathUtils.lerp(leftArm.current.rotation.z, -0.12 + Math.sin(t * 1.6) * 0.03, 0.1)
    }
  })

  const armColor = clothing ? CLOTH_ARM : SKIN

  return (
    <group ref={group} position={[0.15, -0.43, -2.55]} scale={0.82}>
      {/* ============================ HEAD ============================ */}
      <group ref={head} position={[0, NECK, 0]}>
        {/* dust smudges plastered across the face */}
        {[
          [-0.28, 0.16, 0.5], [-0.12, 0.12, 0.52], [0.14, 0.13, 0.52], [0.29, 0.17, 0.5],
          [-0.34, 0.29, 0.45], [0.35, 0.3, 0.44], [0.0, 0.63, 0.5], [-0.08, 0.68, 0.48], [0.1, 0.66, 0.48],
        ].map(([x, y, z], i) => (
          <mesh key={`dust-cheek-${i}`} position={[x, y, z]} scale={[1, 0.7, 0.45]}>
            <sphereGeometry args={[0.028 + (i % 3) * 0.014, 10, 10]} />
            <meshStandardMaterial color={i % 3 === 0 ? GRIME : DUST} transparent opacity={0.55} roughness={1} />
          </mesh>
        ))}

        {/* head */}
        <mesh position={[0, 0.37, 0]} scale={[1.08, 1.02, 0.95]} castShadow>
          <sphereGeometry args={[0.6, 64, 64]} />
          <meshStandardMaterial color={SKIN} roughness={0.72} />
        </mesh>

        {/* soft cheeks */}
        {[-1, 1].map(side => (
          <mesh key={`cheek-${side}`} position={[side * 0.43, 0.23, 0.36]} scale={[1.05, 0.72, 0.55]}>
            <sphereGeometry args={[0.16, 32, 32]} />
            <meshStandardMaterial color="#f0ad86" roughness={0.76} />
          </mesh>
        ))}

        {/* rounded logo-style hairdo */}
        <mesh position={[0, 0.79, -0.02]} scale={[1.12, 0.82, 0.92]} castShadow>
          <sphereGeometry args={[0.48, 48, 32]} />
          <meshStandardMaterial color={HAIR} roughness={0.88} />
        </mesh>
        {[-0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4].map((x, i) => (
          <mesh
            key={`hair-top-${i}`}
            position={[x, 0.87 - Math.abs(x) * 0.42, 0.12 + (i % 3) * 0.018]}
            rotation={[0.15, 0, x * 1.15]}
            scale={[1, 1.05 + (i % 2) * 0.08, 0.88]}
            castShadow
          >
            <sphereGeometry args={[0.095 + (i % 2) * 0.012, 18, 18]} />
            <meshStandardMaterial color={i % 3 === 0 ? HAIR_LT : i % 2 === 0 ? HAIR_MD : '#28201f'} roughness={0.92} />
          </mesh>
        ))}
        {[-1, 1].map(side => (
          <group key={`hair-side-${side}`}>
            {[-0.12, 0.02, 0.16].map((y, i) => (
              <mesh key={y} position={[side * (0.43 + i * 0.055), 0.63 + y, 0.2]} rotation={[0.05, 0, side * (0.28 + i * 0.12)]} castShadow>
                <sphereGeometry args={[0.14 - i * 0.012, 24, 24]} />
                <meshStandardMaterial color={i === 1 ? HAIR_MD : HAIR} roughness={0.92} />
              </mesh>
            ))}
          </group>
        ))}

        {/* ears */}
        {[-1, 1].map(side => (
          <group key={`ear-${side}`} position={[side * 0.6, 0.33, -0.01]}>
            <mesh castShadow scale={[0.78, 1.05, 0.46]}>
              <sphereGeometry args={[0.16, 32, 32]} />
              <meshStandardMaterial color={SKIN_DEEP} roughness={0.72} />
            </mesh>
            <mesh position={[side * 0.012, 0.01, 0.055]} scale={[0.55, 0.7, 0.22]}>
              <sphereGeometry args={[0.095, 24, 24]} />
              <meshStandardMaterial color="#b87558" roughness={0.78} />
            </mesh>
          </group>
        ))}

        {/* eyes — blink as a group, gaze via the pupil group */}
        {[-1, 1].map(side => (
          <group key={`eye-${side}`} ref={side === -1 ? leftEye : rightEye} position={[side * 0.21, 0.43, 0.5]}>
            <mesh scale={[1.12, 1.16, 0.58]}>
              <sphereGeometry args={[0.155, 32, 32]} />
              <meshStandardMaterial color="#fffdf8" roughness={0.32} />
            </mesh>
            <group ref={side === -1 ? leftPupil : rightPupil} position={[0, -0.03, 0.075]}>
              <mesh scale={[0.92, 1.04, 0.58]}>
                <sphereGeometry args={[0.082, 32, 32]} />
                <meshStandardMaterial color={IRIS} roughness={0.42} />
              </mesh>
              <mesh position={[0, 0, 0.05]} scale={[0.88, 1.05, 0.48]}>
                <sphereGeometry args={[0.041, 24, 24]} />
                <meshStandardMaterial color="#090909" roughness={0.2} />
              </mesh>
              <mesh position={[-0.03, 0.04, 0.075]}>
                <sphereGeometry args={[0.018, 16, 16]} />
                <meshBasicMaterial color="#fff" />
              </mesh>
            </group>
          </group>
        ))}

        {/* brows */}
        {[-1, 1].map(side => (
          <mesh key={`brow-${side}`} position={[side * 0.24, 0.57, 0.555]} rotation={[0, 0, side * -0.14]} scale={[1.12, 0.7, 0.4]}>
            <torusGeometry args={[0.105, 0.018, 10, 28, Math.PI]} />
            <meshStandardMaterial color={BROW} roughness={0.82} />
          </mesh>
        ))}

        {/* nose */}
        <mesh position={[0, 0.23, 0.6]} scale={[0.82, 1.12, 0.72]}>
          <sphereGeometry args={[0.065, 32, 32]} />
          <meshStandardMaterial color="#dfa17a" roughness={0.68} />
        </mesh>
        {[-1, 1].map(side => (
          <mesh key={`nostril-${side}`} position={[side * 0.025, 0.2, 0.638]} scale={[0.38, 0.25, 0.18]}>
            <sphereGeometry args={[0.035, 16, 16]} />
            <meshStandardMaterial color="#b8785e" roughness={0.75} />
          </mesh>
        ))}

        {/* smile */}
        <mesh position={[0, 0.05, 0.61]} scale={[1.06, 0.5, 0.18]}>
          <sphereGeometry args={[0.155, 32, 20]} />
          <meshStandardMaterial color={MOUTH} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.055, 0.625]} scale={[0.82, 0.2, 0.1]}>
          <boxGeometry args={[0.18, 0.035, 0.018]} />
          <meshStandardMaterial color="#fffaf2" roughness={0.35} />
        </mesh>
      </group>

      {/* ============================ TORSO =========================== */}
      {clothing ? (
        <group>
          <mesh position={[0, 0.72, 0]} castShadow>
            <capsuleGeometry args={[0.34, 0.48, 10, 20]} />
            <meshStandardMaterial color={CLOTH} roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.77, 0.345]}>
            <boxGeometry args={[0.012, 0.48, 0.012]} />
            <meshStandardMaterial color="#dbeaf2" />
          </mesh>
          {[0.58, 0.78, 0.98].map(y => (
            <mesh key={y} position={[0.04, y, 0.355]}>
              <sphereGeometry args={[0.035, 12, 12]} />
              <meshStandardMaterial color="#e4edf1" />
            </mesh>
          ))}
        </group>
      ) : (
        <mesh position={[0, 0.76, 0]} castShadow>
          <capsuleGeometry args={[0.31, 0.38, 10, 20]} />
          <meshStandardMaterial color={SKIN_2} roughness={0.72} />
        </mesh>
      )}

      {/* shoulders / upper body volume */}
      <mesh position={[0, 0.98, 0]} castShadow>
        <sphereGeometry args={[0.3, 24, 20]} />
        <meshStandardMaterial color={clothing ? CLOTH : SKIN_2} roughness={0.76} />
      </mesh>

      {/* grime patches smeared on the body */}
      {[
        [-0.16, 0.7, 0.35], [0.15, 0.63, 0.35], [0.02, 0.9, 0.34], [-0.21, 0.87, 0.34], [0.19, 0.85, 0.34],
      ].map(([x, y, z], i) => (
        <mesh key={`body-dirt-${i}`} position={[x, y, z]} scale={[1, 0.8, 0.5]}>
          <sphereGeometry args={[0.03 + (i % 2) * 0.016, 10, 10]} />
          <meshStandardMaterial color={i % 2 ? DUST : GRIME} transparent opacity={0.45} roughness={1} />
        </mesh>
      ))}

      {/* ============================ ARMS ============================ */}
      <group ref={leftArm} position={[-0.43, 0.98, 0]} rotation={[0, 0, -0.12]}>
        <mesh position={[0, -0.3, 0]} castShadow>
          <capsuleGeometry args={[0.105, 0.42, 8, 16]} />
          <meshStandardMaterial color={armColor} roughness={0.74} />
        </mesh>
        <mesh position={[0, -0.6, 0]} castShadow>
          <sphereGeometry args={[0.13, 20, 20]} />
          <meshStandardMaterial color={SKIN} roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.36, 0.1]} scale={[1, 0.8, 0.6]}>
          <sphereGeometry args={[0.05, 10, 10]} />
          <meshStandardMaterial color={GRIME} transparent opacity={0.5} roughness={1} />
        </mesh>
      </group>

      <group ref={rightArm} position={[0.43, 0.98, 0]} rotation={[0, 0, 0.12]}>
        <mesh position={[0, -0.3, 0]} castShadow>
          <capsuleGeometry args={[0.105, 0.42, 8, 16]} />
          <meshStandardMaterial color={armColor} roughness={0.74} />
        </mesh>
        <mesh position={[0, -0.6, 0]} castShadow>
          <sphereGeometry args={[0.13, 20, 20]} />
          <meshStandardMaterial color={SKIN} roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.36, 0.1]} scale={[1, 0.8, 0.6]}>
          <sphereGeometry args={[0.05, 10, 10]} />
          <meshStandardMaterial color={GRIME} transparent opacity={0.5} roughness={1} />
        </mesh>
      </group>

      {/* ============================ LEGS ============================ */}
      {[-1, 1].map(side => (
        <group key={`leg-${side}`}>
          <mesh position={[side * 0.17, 0.05, 0]} castShadow>
            <capsuleGeometry args={[0.15, 0.48, 8, 16]} />
            <meshStandardMaterial color={PANTS} roughness={0.9} />
          </mesh>
          <mesh position={[side * 0.17, -0.1, 0.145]}>
            <boxGeometry args={[0.11, 0.045, 0.015]} />
            <meshStandardMaterial color="#7e6b55" roughness={1} />
          </mesh>
          {/* mud / dirt on the trousers */}
          <mesh position={[side * 0.24, -0.02, 0.16]} scale={[1, 0.9, 0.55]}>
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshStandardMaterial color={GRIME} transparent opacity={0.5} roughness={1} />
          </mesh>
          <mesh position={[side * 0.1, -0.22, 0.15]} scale={[1, 0.9, 0.55]}>
            <sphereGeometry args={[0.032, 10, 10]} />
            <meshStandardMaterial color={DUST} transparent opacity={0.5} roughness={1} />
          </mesh>
        </group>
      ))}

      {/* sandals */}
      {[-1, 1].map(side => (
        <group key={`sandal-${side}`} position={[side * 0.17, -0.27, 0.09]}>
          <mesh scale={[1, 0.25, 1.35]} castShadow>
            <capsuleGeometry args={[0.18, 0.16, 8, 16]} />
            <meshStandardMaterial color={SANDAL} />
          </mesh>
          <mesh position={[0, 0.08, 0.13]} scale={[1, 0.16, 1]}>
            <torusGeometry args={[0.11, 0.025, 8, 18, Math.PI]} />
            <meshStandardMaterial color="#f7e4a3" />
          </mesh>
        </group>
      ))}

      {/* low dust cloud scuffing around his feet */}
      {[[-0.24, 0.12], [0.26, -0.02], [0.04, -0.26], [-0.06, 0.3]].map(([x, z], i) => (
        <mesh key={`foot-dust-${i}`} position={[x, -0.3, z]} scale={[1.4, 0.6, 1]}>
          <sphereGeometry args={[0.14 + i * 0.02, 12, 10]} />
          <meshStandardMaterial color={DUST} transparent opacity={0.2} roughness={1} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

function Dustbin({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* body */}
      <mesh position={[0, 0.5, 0]} castShadow><cylinderGeometry args={[0.38, 0.45, 0.9, 20]} /><meshStandardMaterial color="#315e63" roughness={0.8} /></mesh>
      {/* ribs / bands */}
      {[0.2, 0.5, 0.8].map(y => (
        <mesh key={`band-${y}`} position={[0, y, 0]}><cylinderGeometry args={[0.405, 0.405, 0.045, 20]} /><meshStandardMaterial color="#24484b" /></mesh>
      ))}
      {/* lid + top opening */}
      <mesh position={[0, 0.98, 0]} castShadow><cylinderGeometry args={[0.45, 0.45, 0.12, 20]} /><meshStandardMaterial color="#24484b" /></mesh>
      <mesh position={[0, 1.06, 0]}><cylinderGeometry args={[0.32, 0.32, 0.055, 20]} /><meshStandardMaterial color="#172e30" /></mesh>
      {/* lid handle */}
      <mesh position={[0, 1.1, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.085, 0.022, 10, 18]} /><meshStandardMaterial color="#172e30" /></mesh>
      {/* vertical seams */}
      {[-0.27, 0.27].map(x => <mesh key={x} position={[x, 0.45, 0.38]}><boxGeometry args={[0.035, 0.55, 0.02]} /><meshStandardMaterial color="#7da59a" /></mesh>)}
      {/* litter bag beside the bin */}
      <mesh position={[0.62, 0.24, 0.16]} scale={[1, 0.92, 1]} castShadow><sphereGeometry args={[0.3, 18, 16]} /><meshStandardMaterial color="#2b2b31" roughness={0.95} /></mesh>
      <mesh position={[0.62, 0.46, 0.16]}><sphereGeometry args={[0.11, 12, 12]} /><meshStandardMaterial color="#39393f" roughness={0.95} /></mesh>
    </group>
  )
}

/* Draws a shop name onto a canvas so signboards need no external font. */
function useSignTexture(text: string, bg: string, fg: string) {
  return useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 96
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.strokeStyle = 'rgba(255,255,255,.3)'
      ctx.lineWidth = 6
      ctx.strokeRect(7, 7, canvas.width - 14, canvas.height - 14)
      ctx.fillStyle = fg
      ctx.font = 'bold 52px Arial, Helvetica, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2)
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    return tex
  }, [text, bg, fg])
}

function ShopBuilding({ position, color, awning, name, signBg = '#365b73', signFg = '#eaf3f8' }: {
  position: [number, number, number]; color: string; awning: string
  name?: string; signBg?: string; signFg?: string
}) {
  const sign = useSignTexture(name || '', signBg, signFg)
  return (
    <group position={position}>
      <mesh position={[0, 1.55, 0]} castShadow><boxGeometry args={[3.1, 3.1, 2.2]} /><meshStandardMaterial color={color} roughness={0.72} /></mesh>
      {/* roof parapet + sign board */}
      <mesh position={[0, 2.9, 1.05]} castShadow><boxGeometry args={[3.35, 0.4, 0.2]} /><meshStandardMaterial color="#c9b48e" /></mesh>
      <mesh position={[0, 2.32, 1.16]}><boxGeometry args={[2.6, 0.5, 0.07]} /><meshStandardMaterial color={signBg} /></mesh>
      {name && (
        <mesh position={[0, 2.32, 1.2]}>
          <planeGeometry args={[2.46, 0.44]} />
          <meshBasicMaterial map={sign} toneMapped={false} />
        </mesh>
      )}
      {/* door + windows */}
      <mesh position={[0, 1.4, 1.16]}><boxGeometry args={[1.0, 1.5, 0.08]} /><meshStandardMaterial color="#5c3b31" /></mesh>
      {[-1, 1].map(side => <mesh key={side} position={[side * 1.06, 1.5, 1.14]}><boxGeometry args={[0.66, 1.3, 0.08]} /><meshStandardMaterial color="#8fd0de" metalness={0.1} roughness={0.18} /></mesh>)}
      {/* upper-floor window row */}
      {[-1, 0, 1].map(x => (
        <mesh key={`up-${x}`} position={[x, 2.72, 1.12]}>
          <boxGeometry args={[0.46, 0.46, 0.06]} />
          <meshStandardMaterial color="#8fd0de" metalness={0.1} roughness={0.2} />
        </mesh>
      ))}
      {/* awning */}
      <mesh position={[0, 2.55, 1.42]} rotation={[0.24, 0, 0]}><boxGeometry args={[3.3, 0.06, 0.7]} /><meshStandardMaterial color={awning} roughness={0.85} /></mesh>
      {/* varied roofline: rooftop unit + water tank */}
      <mesh position={[0.75, 3.22, -0.4]} castShadow><boxGeometry args={[0.8, 0.44, 0.8]} /><meshStandardMaterial color="#b3a488" /></mesh>
      <mesh position={[-0.8, 3.28, -0.5]} castShadow><cylinderGeometry args={[0.32, 0.32, 0.6, 14]} /><meshStandardMaterial color="#5f7d86" /></mesh>
      {/* goods laid out in front */}
      <group position={[0, 0.86, 1.5]}>
        {[-1.42, -1.05, -0.68, -0.31, 0.06, 0.43, 0.8, 1.17].map((x, i) => (
          <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.32, 0.12, 0.44]} /><meshStandardMaterial color={i % 2 ? '#fff1d1' : '#dc725d'} /></mesh>
        ))}
      </group>
    </group>
  )
}

function Tree({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.85, 0]} castShadow><cylinderGeometry args={[0.12, 0.17, 1.7, 12]} /><meshStandardMaterial color="#72533a" roughness={0.95} /></mesh>
      <mesh position={[0, 2.1, 0]} castShadow><sphereGeometry args={[0.76, 22, 18]} /><meshStandardMaterial color="#5aa063" roughness={0.9} /></mesh>
      <mesh position={[-0.4, 1.9, 0.2]} castShadow><sphereGeometry args={[0.5, 18, 14]} /><meshStandardMaterial color="#71b871" roughness={0.9} /></mesh>
      <mesh position={[0.42, 1.98, -0.14]} castShadow><sphereGeometry args={[0.44, 18, 14]} /><meshStandardMaterial color="#4e9358" roughness={0.9} /></mesh>
    </group>
  )
}

function Bee({ offset, center }: { offset: [number, number, number]; center: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.elapsedTime * 1.15 + offset[0]
    ref.current.position.set(
      center[0] + Math.cos(t) * 0.34,
      center[1] + Math.sin(t * 1.7) * 0.12,
      center[2] + Math.sin(t) * 0.24,
    )
  })
  return (
    <group ref={ref}>
      <mesh scale={[1.45, 0.7, 0.7]} castShadow>
        <sphereGeometry args={[0.055, 12, 8]} />
        <meshStandardMaterial color="#f2bf32" />
      </mesh>
      {[-1, 1].map(side => (
        <mesh key={side} position={[0, 0.055, side * 0.035]} rotation={[side * 0.6, 0, 0]}>
          <sphereGeometry args={[0.045, 10, 8]} />
          <meshStandardMaterial color="#d8eff2" transparent opacity={0.7} />
        </mesh>
      ))}
    </group>
  )
}

function Car({ position, color, direction = 1, speed = 1 }: { position: [number, number, number]; color: string; direction?: number; speed?: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const span = 26
    const x = (((clock.elapsedTime * 1.7 * speed * direction + position[0] + span / 2) % span) + span) % span - span / 2
    ref.current.position.x = x
  })
  return (
    <group ref={ref} position={position} rotation={[0, direction === 1 ? 0 : Math.PI, 0]}>
      {/* lower body */}
      <RoundedBox args={[2.05, 0.5, 0.92]} radius={0.16} smoothness={4} position={[0, 0.52, 0]} castShadow>
        <meshStandardMaterial color={color} metalness={0.45} roughness={0.35} />
      </RoundedBox>
      {/* cabin */}
      <RoundedBox args={[1.14, 0.54, 0.82]} radius={0.16} smoothness={4} position={[-0.06, 0.96, 0]} castShadow>
        <meshStandardMaterial color={color} metalness={0.45} roughness={0.35} />
      </RoundedBox>
      {/* glass */}
      <mesh position={[-0.06, 1.0, 0.415]}><boxGeometry args={[0.92, 0.34, 0.02]} /><meshStandardMaterial color="#0e1a26" metalness={0.7} roughness={0.08} /></mesh>
      <mesh position={[-0.06, 1.0, -0.415]}><boxGeometry args={[0.92, 0.34, 0.02]} /><meshStandardMaterial color="#0e1a26" metalness={0.7} roughness={0.08} /></mesh>
      <mesh position={[0.52, 0.98, 0]} rotation={[0, 0, -0.3]}><boxGeometry args={[0.02, 0.36, 0.74]} /><meshStandardMaterial color="#0e1a26" metalness={0.7} roughness={0.08} /></mesh>
      <mesh position={[-0.64, 0.98, 0]} rotation={[0, 0, 0.3]}><boxGeometry args={[0.02, 0.36, 0.74]} /><meshStandardMaterial color="#0e1a26" metalness={0.7} roughness={0.08} /></mesh>
      {/* headlights (front faces +x) */}
      {[0.3, -0.3].map(z => (
        <mesh key={`hl-${z}`} position={[1.0, 0.56, z]}>
          <sphereGeometry args={[0.085, 12, 12]} />
          <meshStandardMaterial color="#fff7dc" emissive="#ffe08a" emissiveIntensity={0.9} />
        </mesh>
      ))}
      {/* taillights */}
      {[0.3, -0.3].map(z => (
        <mesh key={`tl-${z}`} position={[-1.03, 0.56, z]}>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial color="#ff5a52" emissive="#ff3b30" emissiveIntensity={0.8} />
        </mesh>
      ))}
      {/* wheels */}
      {[[0.63, 0.42], [-0.63, 0.42], [0.63, -0.42], [-0.63, -0.42]].map(([wx, wz], i) => (
        <mesh key={`wheel-${i}`} position={[wx, 0.3, wz]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.22, 22]} />
          <meshStandardMaterial color="#161618" roughness={0.75} />
        </mesh>
      ))}
    </group>
  )
}

function Pedestrian({ position, shirt, skin, speed = 1 }: { position: [number, number, number]; shirt: string; skin: string; speed?: number }) {
  const ref = useRef<THREE.Group>(null)
  const leftArm = useRef<THREE.Group>(null)
  const rightArm = useRef<THREE.Group>(null)
  const leftLeg = useRef<THREE.Group>(null)
  const rightLeg = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed + position[2]
    if (ref.current) ref.current.position.x = position[0] + Math.sin(t) * 0.6
    /* limbs swing from shoulder / hip pivots while walking */
    const swing = Math.sin(t * 4.5) * 0.5
    if (leftArm.current) leftArm.current.rotation.x = swing
    if (rightArm.current) rightArm.current.rotation.x = -swing
    if (leftLeg.current) leftLeg.current.rotation.x = -swing
    if (rightLeg.current) rightLeg.current.rotation.x = swing
  })
  return (
    <group ref={ref} position={position}>
      <mesh position={[0, 1.28, 0]} castShadow><sphereGeometry args={[0.2, 24, 24]} /><meshStandardMaterial color={skin} roughness={0.72} /></mesh>
      <mesh position={[0, 1.42, -0.02]} castShadow><sphereGeometry args={[0.2, 22, 18, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#2c2320" roughness={0.9} /></mesh>
      <mesh position={[0, 0.72, 0]} castShadow><capsuleGeometry args={[0.22, 0.55, 8, 16]} /><meshStandardMaterial color={shirt} roughness={0.8} /></mesh>
      <group ref={leftArm} position={[-0.26, 0.98, 0]}>
        <mesh position={[0, -0.24, 0]} castShadow><capsuleGeometry args={[0.06, 0.44, 8, 12]} /><meshStandardMaterial color={skin} roughness={0.75} /></mesh>
      </group>
      <group ref={rightArm} position={[0.26, 0.98, 0]}>
        <mesh position={[0, -0.24, 0]} castShadow><capsuleGeometry args={[0.06, 0.44, 8, 12]} /><meshStandardMaterial color={skin} roughness={0.75} /></mesh>
      </group>
      <group ref={leftLeg} position={[-0.12, 0.41, 0]}>
        <mesh position={[0, -0.36, 0]} castShadow><capsuleGeometry args={[0.07, 0.58, 8, 12]} /><meshStandardMaterial color="#3f4b55" roughness={0.85} /></mesh>
      </group>
      <group ref={rightLeg} position={[0.12, 0.41, 0]}>
        <mesh position={[0, -0.36, 0]} castShadow><capsuleGeometry args={[0.07, 0.58, 8, 12]} /><meshStandardMaterial color="#3f4b55" roughness={0.85} /></mesh>
      </group>
    </group>
  )
}

/* A shopkeeper standing behind the counter, idly greeting passers-by. */
function Shopkeeper({ position, shirt, skin, hat }: { position: [number, number, number]; shirt: string; skin: string; hat?: string }) {
  const body = useRef<THREE.Group>(null)
  const arm = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + position[0]
    if (body.current) body.current.rotation.z = Math.sin(t * 1.1) * 0.025
    if (arm.current) arm.current.rotation.z = THREE.MathUtils.lerp(arm.current.rotation.z, -0.4 + Math.sin(t * 1.5) * 0.3, 0.06)
  })
  return (
    <group position={position}>
      <group ref={body}>
        {/* head + hair */}
        <mesh position={[0, 1.28, 0]} castShadow><sphereGeometry args={[0.2, 24, 24]} /><meshStandardMaterial color={skin} roughness={0.75} /></mesh>
        <mesh position={[0, 1.42, -0.02]} castShadow><sphereGeometry args={[0.2, 22, 18, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={hat || '#241d1a'} roughness={0.92} /></mesh>
        {/* torso */}
        <mesh position={[0, 0.74, 0]} castShadow><capsuleGeometry args={[0.23, 0.56, 8, 16]} /><meshStandardMaterial color={shirt} roughness={0.82} /></mesh>
        {/* left arm resting on the counter */}
        <mesh position={[-0.27, 0.5, 0.06]} castShadow><capsuleGeometry args={[0.06, 0.42, 8, 12]} /><meshStandardMaterial color={skin} roughness={0.78} /></mesh>
        {/* right arm waving hello */}
        <group ref={arm} position={[0.28, 0.98, 0]}>
          <mesh position={[0, -0.24, 0]} castShadow><capsuleGeometry args={[0.06, 0.44, 8, 12]} /><meshStandardMaterial color={skin} roughness={0.78} /></mesh>
        </group>
        {/* legs */}
        {[-1, 1].map(s => (
          <mesh key={s} position={[s * 0.12, 0.12, 0]} castShadow><capsuleGeometry args={[0.075, 0.56, 8, 12]} /><meshStandardMaterial color="#4a3a2c" roughness={0.9} /></mesh>
        ))}
      </group>
    </group>
  )
}

function StreetLamp({ position, night }: { position: [number, number, number]; night: boolean }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.15, 0]} castShadow><cylinderGeometry args={[0.06, 0.08, 2.3, 12]} /><meshStandardMaterial color="#31505b" /></mesh>
      <mesh position={[0, 2.35, 0]} castShadow><sphereGeometry args={[0.18, 16, 16]} /><meshStandardMaterial color="#ffe09a" emissive="#ffd66e" emissiveIntensity={night ? 1.4 : 0.35} /></mesh>
    </group>
  )
}

function RoadDetails() {
  return (
    <>
      {/* stacked market crates */}
      {[-3.2, -1.8, 1.7, 3.3].map((x, i) => (
        <group key={`crate-${i}`} position={[x, -0.43, -4.4 + (i % 2) * 1.1]}>
          <mesh position={[0, 0.22, 0]} castShadow><boxGeometry args={[0.7, 0.44, 0.55]} /><meshStandardMaterial color={i % 2 ? '#9b6547' : '#b17b50'} /></mesh>
          {[-0.23, 0.23].map(s => <mesh key={s} position={[s, 0.22, 0.281]}><boxGeometry args={[0.025, 0.38, 0.018]} /><meshStandardMaterial color="#704731" /></mesh>)}
        </group>
      ))}
      {/* potted plant */}
      <group position={[5.2, -0.45, -1.4]}>
        <mesh position={[0, 0.35, 0]} castShadow><cylinderGeometry args={[0.24, 0.3, 0.7, 14]} /><meshStandardMaterial color="#b25f48" /></mesh>
        <mesh position={[0, 0.9, 0]} castShadow><sphereGeometry args={[0.42, 18, 16]} /><meshStandardMaterial color="#5fa562" roughness={0.9} /></mesh>
      </group>
      {/* roadside water drum */}
      <group position={[-5.6, -0.45, -1.0]}>
        <mesh position={[0, 0.42, 0]} castShadow><cylinderGeometry args={[0.32, 0.32, 0.84, 18]} /><meshStandardMaterial color="#4b7fa3" roughness={0.6} /></mesh>
        <mesh position={[0, 0.85, 0]}><cylinderGeometry args={[0.34, 0.34, 0.06, 18]} /><meshStandardMaterial color="#39678a" /></mesh>
      </group>
    </>
  )
}

/* Star field generated once (module scope) so we never allocate per frame. */
function createStarField(): THREE.BufferGeometry {
  const count = 600
  const positions = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2
    const phi = Math.random() * Math.PI * 0.42
    const r = 40 + Math.random() * 24
    positions[i * 3] = Math.cos(theta) * Math.sin(phi) * r
    positions[i * 3 + 1] = Math.cos(phi) * r
    positions[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  return geometry
}

const STAR_FIELD = createStarField()

/* Sun: bright distant disc that follows the phase's sun colour (hidden at night). */
function Sun({ color, night }: { color: string; night: boolean }) {
  return (
    <group position={[12, 14, -14]} visible={!night}>
      <mesh>
        <sphereGeometry args={[1.7, 32, 32]} />
        <meshBasicMaterial color={color} fog={false} toneMapped={false} />
      </mesh>
      <mesh scale={1.7}>
        <sphereGeometry args={[1.7, 24, 24]} />
        <meshBasicMaterial color={color} fog={false} transparent opacity={0.2} toneMapped={false} />
      </mesh>
    </group>
  )
}

/* Moon + craters and a scattered star field, only shown at night. */
function NightSky({ night }: { night: boolean }) {
  const craters: [number, number, number][] = [
    [0.42, 0.32, 1.36],
    [-0.5, -0.18, 1.32],
    [0.08, -0.58, 1.36],
  ]
  return (
    <>
      <points geometry={STAR_FIELD} visible={night}>
        <pointsMaterial size={0.9} sizeAttenuation color="#ffffff" transparent opacity={0.9} fog={false} depthWrite={false} />
      </points>
      <group position={[-11, 13, -14]} visible={night}>
        <mesh>
          <sphereGeometry args={[1.5, 32, 32]} />
          <meshBasicMaterial color="#eef2ff" fog={false} toneMapped={false} />
        </mesh>
        <mesh scale={1.5}>
          <sphereGeometry args={[1.5, 24, 24]} />
          <meshBasicMaterial color="#c7d4ff" fog={false} transparent opacity={0.16} toneMapped={false} />
        </mesh>
        {craters.map((p, i) => (
          <mesh key={`crater-${i}`} position={p}>
            <sphereGeometry args={[0.24, 16, 16]} />
            <meshBasicMaterial color="#d6ddf2" fog={false} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </>
  )
}

/* Cheap background blocks suggesting a wider neighbourhood behind the shops. */
function Skyline() {
  const blocks: [number, number, number, number, string][] = [
    [-9.6, -9.4, 2.4, 3.8, '#8f9bb0'],
    [-7.4, -10.6, 1.8, 5.4, '#7d8aa2'],
    [8.9, -9.8, 2.6, 4.2, '#9aa3b5'],
    [10.8, -11.0, 1.8, 5.8, '#8490a6'],
    [0.6, -11.6, 3.4, 6.2, '#8a94a8'],
    [-2.6, -12.4, 2.0, 4.6, '#95a0b3'],
  ]
  return (
    <>
      {blocks.map(([x, z, w, h, color], i) => (
        <mesh key={`bg-${i}`} position={[x, -0.45 + h / 2, z]} castShadow receiveShadow>
          <boxGeometry args={[w, h, 2]} />
          <meshStandardMaterial color={color} roughness={0.92} />
        </mesh>
      ))}
    </>
  )
}

function Scene({ ownedShirt }: { ownedShirt: boolean }) {
  const [phase, setPhase] = useState({ name: 'Morning', sky: '#8fd3ef', fog: '#c9e3e7', ambient: 1.55, hemi: 1.05, sun: 2.15, sunColor: '#fff1bd' })
  useEffect(() => {
    const update = () => {
      const parts = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date())
      const hour = Number(parts.find(p => p.type === 'hour')?.value || 0)
      const minute = Number(parts.find(p => p.type === 'minute')?.value || 0)
      const decimal = hour + minute / 60
      if (decimal >= 5 && decimal < 11) setPhase({ name: 'Morning', sky: '#8fd3ef', fog: '#c9e3e7', ambient: 1.55, hemi: 1.05, sun: 2.15, sunColor: '#fff1bd' })
      else if (decimal < 16) setPhase({ name: 'Afternoon', sky: '#72bfea', fog: '#afd1df', ambient: 1.8, hemi: 1.15, sun: 2.8, sunColor: '#fff5d0' })
      else if (decimal < 19) setPhase({ name: 'Evening', sky: '#d99072', fog: '#e3b18c', ambient: 1.05, hemi: 0.7, sun: 1.65, sunColor: '#ffb35c' })
      else setPhase({ name: 'Night', sky: '#17263f', fog: '#263952', ambient: 0.38, hemi: 0.28, sun: 0.35, sunColor: '#92a9d2' })
    }
    update()
    const timer = window.setInterval(update, 30000)
    return () => window.clearInterval(timer)
  }, [])

  const night = phase.name === 'Night'

  return (
    <>
      <color attach="background" args={[phase.sky]} />
      <fog attach="fog" args={[phase.fog, 13, 26]} />
      <ambientLight intensity={phase.ambient} />
      <hemisphereLight args={[night ? '#7184ad' : '#dff4ff', '#7d795f', phase.hemi]} />
      <directionalLight position={[6, night ? 4 : 10, 6]} intensity={phase.sun} color={phase.sunColor} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} />

      {/* sky: sun by day, moon + stars by night */}
      <Sun color={phase.sunColor} night={night} />
      <NightSky night={night} />

      {/* ground base fills gaps between road and buildings */}
      <mesh position={[0, -0.52, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 60]} />
        <meshStandardMaterial color="#57614a" roughness={1} />
      </mesh>

      {/* asphalt road */}
      <mesh position={[0, -0.48, 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 14]} />
        <meshStandardMaterial color="#5b6474" roughness={0.96} />
      </mesh>
      {/* dashed centre line */}
      {Array.from({ length: 12 }, (_, i) => -13 + i * 2.3).map(x => (
        <mesh key={`dash-${x}`} position={[x, -0.47, 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.3, 0.16]} />
          <meshStandardMaterial color="#e9e2c8" />
        </mesh>
      ))}

      {/* sidewalk + curb */}
      <mesh position={[0, -0.46, -3.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 2.6]} />
        <meshStandardMaterial color="#d3c6aa" roughness={0.94} />
      </mesh>
      <mesh position={[0, -0.44, -4.98]} receiveShadow>
        <boxGeometry args={[30, 0.1, 0.16]} />
        <meshStandardMaterial color="#b9ab8e" roughness={0.9} />
      </mesh>

      {/* colourful neighbourhood */}
      <ShopBuilding position={[-4.2, -0.45, -5.6]} color="#d9a66f" awning="#c9564f" name="SHERU CHAI" signBg="#8a3e2a" signFg="#ffe9c2" />
      <ShopBuilding position={[4.1, -0.45, -5.7]} color="#9ec1cb" awning="#4f8fa6" name="SHERU PAN" signBg="#2f6b53" signFg="#eafff2" />
      <Shopkeeper position={[-4.2, -0.45, -4.05]} shirt="#c9552f" skin="#9b6548" hat="#3a2a24" />
      <Shopkeeper position={[4.1, -0.45, -4.15]} shirt="#3f7d5c" skin="#c58b64" hat="#26343a" />
      <mesh position={[0, 2.3, -7.2]} castShadow><boxGeometry args={[3, 4.6, 2]} /><meshStandardMaterial color="#b9b2d2" /></mesh>
      {[1.2, 2.4, 3.6].map(y => (
        [-0.8, 0.8].map(x => <mesh key={`win-${x}-${y}`} position={[x, y, -6.18]}><boxGeometry args={[0.6, 0.72, 0.05]} /><meshStandardMaterial color="#91c4d1" metalness={0.1} roughness={0.2} /></mesh>)
      ))}
      {/* faint skyline of extra buildings behind the street */}
      <Skyline />

      <Tree position={[-6.4, -0.45, -3.9]} />
      <Tree position={[6.3, -0.45, -4.0]} />
      <Tree position={[-8.4, -0.45, -6.2]} />

      <StreetLamp position={[-6, -0.45, -1.2]} night={night} />
      <StreetLamp position={[6, -0.45, -1.2]} night={night} />

      <Dustbin position={[2.05, -0.45, -2.45]} />
      <Dustbin position={[-2.6, -0.45, -2.5]} />
      <Dustbin position={[3.6, -0.45, -3.05]} />
      <Pedestrian position={[-5.4, -0.43, -2.2]} shirt="#f1a34d" skin="#9b6548" />
      <Pedestrian position={[5.2, -0.43, -2.6]} shirt="#73b9a2" skin="#c58b64" speed={0.7} />
      <Pedestrian position={[0, -0.43, -3.2]} shirt="#d86c72" skin="#b97d58" speed={1.2} />

      {/* traffic */}
      <Car position={[-7, -0.47, 3.4]} color="#e6aa3a" direction={1} speed={1} />
      <Car position={[7, -0.47, 5.6]} color="#5b9eb4" direction={-1} speed={0.9} />
      <Car position={[-2, -0.47, 1.2]} color="#de6d67" direction={1} speed={1.3} />
      <Car position={[4, -0.47, 7.4]} color="#7d8896" direction={-1} speed={1.1} />

      <RoadDetails />
      {[0, 1, 2, 3].map(i => (
        <Bee key={i} offset={[i * 0.75, i * 0.12, i * 0.31]} center={[2.05 + (i % 3) * 0.24, 0.85 + (i % 2) * 0.28, -2.45 + ((i + 1) % 2) * 0.25]} />
      ))}

      <Minku clothing={ownedShirt} />

      <ContactShadows position={[0, -0.46, -1.5]} opacity={0.5} scale={11} blur={2.6} far={3} />
      <Environment preset="city" />
      <OrbitControls
        makeDefault
        enablePan={false}
        target={[0.1, 0.58, -1.4]}
        minDistance={4.2}
        maxDistance={11}
        minPolarAngle={Math.PI / 3.4}
        maxPolarAngle={Math.PI / 1.9}
      />
    </>
  )
}

export default function WorldScene({ ownedShirt }: { ownedShirt: boolean }) {
  return (
    <Canvas shadows dpr={[1, 1.75]} camera={{ position: [2.9, 2.35, 5.0], fov: 44 }}>
      <Scene ownedShirt={ownedShirt} />
    </Canvas>
  )
}
