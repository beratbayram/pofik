import { Container, Graphics } from 'pixi.js'
import { clamp, easeInOutSine, easeOutCubic } from '../../lib/math'
import { CONFIG } from '../config'
import { PALETTE } from '../draw/palette'

export type HeronState = 'idle' | 'warn' | 'pass' | 'leave'
export type HeronEvent = 'pass' | 'done' | null

const H = CONFIG.heron
const BLEED = 400
const SCALE = 1.7
/** Distance from the bird's origin to its beak tip. */
const FRONT = 104 * SCALE
/** Distance along the flight path, from the entry edge, where the bird waits off screen. */
const OFF = -260

/**
 * A heron flying over the pond, seen only as its shadow. A call warns first while its
 * head pokes in from the edge; while the shadow passes, Pofik has to hold still.
 */
export class Heron {
  readonly view = new Container()
  state: HeronState = 'idle'
  /** Pofik moved during this pass (pecked, or held back on the first heron), so it counts once. */
  spotted = false

  private readonly dim = new Graphics()
  private readonly bird = new Graphics()
  private t = 0
  private dir = 1
  private width = 400
  private y = 300

  constructor() {
    drawHeron(this.bird)
    this.view.addChild(this.dim, this.bird)
    this.view.visible = false
  }

  /** Warning or passing; the dimming that fades out afterwards no longer counts. */
  get busy() {
    return this.state === 'warn' || this.state === 'pass'
  }

  get watching() {
    return this.state === 'pass'
  }

  /** Share of the warning and pass still to come: 1 at the call, 0 once it has gone. */
  get left() {
    const total = H.warn + H.pass
    if (this.state === 'warn') return 1 - this.t / total
    if (this.state === 'pass') return 1 - (H.warn + this.t) / total
    return 0
  }

  get x() {
    return this.bird.x
  }

  get birdY() {
    return this.bird.y
  }

  start(dir: number, worldW: number, worldH: number, y: number) {
    this.state = 'warn'
    this.spotted = false
    this.t = 0
    this.dir = dir
    this.width = worldW
    this.y = y
    this.dim
      .clear()
      .rect(-BLEED, -BLEED, worldW + BLEED * 2, worldH + BLEED * 2)
      .fill(PALETTE.ink)
    this.dim.alpha = 0
    this.bird.position.set(this.along(OFF), y)
    this.bird.scale.set(dir * SCALE, SCALE)
    this.view.visible = true
  }

  cancel() {
    this.state = 'idle'
    this.view.visible = false
  }

  update(dt: number): HeronEvent {
    if (this.state === 'idle') return null
    this.t += dt
    // Slow wing beats, drawn as a gentle squash.
    this.bird.scale.y = SCALE * (0.85 + 0.15 * Math.cos(this.t * 4.2))
    const peek = H.peek - FRONT
    const [dimWarn, dimPass] = H.dim

    if (this.state === 'warn') {
      const k = clamp(this.t / H.warn, 0, 1)
      this.bird.x = this.along(OFF + (peek - OFF) * easeOutCubic(k))
      this.dim.alpha = dimWarn * easeOutCubic(k)
      if (k < 1) return null
      this.state = 'pass'
      this.t = 0
      return 'pass'
    }

    if (this.state === 'leave') {
      const k = clamp(this.t / H.leave, 0, 1)
      this.dim.alpha = dimWarn * (1 - k)
      if (k >= 1) this.cancel()
      return null
    }

    const u = clamp(this.t / H.pass, 0, 1)
    this.bird.x = this.along(peek + (this.width - OFF - peek) * easeInOutSine(u))
    this.bird.y = this.y + Math.sin(u * Math.PI) * 30
    this.dim.alpha = dimWarn + (dimPass - dimWarn) * Math.sin(u * Math.PI)
    if (u < 1) return null
    this.state = 'leave'
    this.t = 0
    return 'done'
  }

  /** Converts a distance along the flight path, from the entry edge, into world x. */
  private along(d: number) {
    return this.dir > 0 ? d : this.width - d
  }
}

/** Big soft silhouette: spread wings, a folded neck and trailing legs. Faces right. */
function drawHeron(g: Graphics) {
  const shadow = { color: PALETTE.ink, alpha: 0.32 }
  // Wings.
  g.moveTo(-20, 0)
    .quadraticCurveTo(-30, -70, -10, -96)
    .quadraticCurveTo(10, -50, 26, -6)
    .closePath()
    .fill(shadow)
  g.moveTo(-14, 4)
    .quadraticCurveTo(-34, 60, -6, 92)
    .quadraticCurveTo(12, 46, 26, 8)
    .closePath()
    .fill(shadow)
  // Body, folded neck, head and long beak.
  g.ellipse(4, 2, 44, 14).fill(shadow)
  g.moveTo(40, -4)
    .quadraticCurveTo(58, -16, 52, 2)
    .quadraticCurveTo(60, 8, 70, 2)
    .lineTo(104, 6)
    .lineTo(70, 10)
    .quadraticCurveTo(52, 16, 40, 8)
    .closePath()
    .fill(shadow)
  // Legs trailing behind.
  g.moveTo(-38, 0).lineTo(-96, -4).lineTo(-96, 4).lineTo(-38, 6).closePath().fill(shadow)
}
