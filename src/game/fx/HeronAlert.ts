import { Container, Graphics, Text } from 'pixi.js'
import { t } from '../../i18n'
import { clamp } from '../../lib/math'
import { Spring } from '../../lib/spring'
import { PALETTE } from '../draw/palette'
import { GAME_FONT } from '../fonts'

const RING = 15
const HEIGHT = 46
const PAD = 8
const GAP = 9

/**
 * The heron warning: a "Hold still!" banner at the top of the insect area. The ring around
 * its eye drains until the heron has gone, and it all turns red while the heron watches.
 */
export class HeronAlert {
  readonly view = new Container()
  private readonly bg = new Graphics()
  private readonly ring = new Graphics()
  private readonly eye = new Graphics()
  private readonly label: Text
  private readonly fade = new Spring(0, { freq: 4, damping: 0.9 })
  private readonly pop = new Spring(1, { freq: 4.5, damping: 0.4 })
  private readonly wobble = new Spring(0, { freq: 7, damping: 0.2 })
  /** What the banner was last drawn for; null forces a redraw. */
  private drawnWatching: boolean | null = null
  private width = 0
  private time = 0

  constructor() {
    this.label = new Text({
      text: '',
      style: { fontFamily: GAME_FONT, fontSize: 22, fontWeight: '700', fill: PALETTE.ink },
      resolution: 2,
    })
    this.label.anchor.set(0.5)
    this.view.addChild(this.bg, this.ring, this.eye, this.label)
    this.view.visible = false
  }

  show() {
    // Checked on every show so a language switch is picked up.
    const label = t('game.holdStill')
    if (this.label.text !== label) {
      this.label.text = label
      this.drawnWatching = null
    }
    this.pop.snap(0.4)
    this.pop.target = 1
    this.fade.target = 1
  }

  hide() {
    this.fade.target = 0
  }

  /** Shakes the banner when a tap is held back. */
  nudge() {
    this.wobble.kick(40)
  }

  /** `left` is the share of the heron's visit still to come, 1 to 0. */
  update(dt: number, x: number, y: number, left: number, watching: boolean) {
    this.time += dt
    this.fade.step(dt)
    this.pop.step(dt)
    this.wobble.step(dt)
    const a = clamp(this.fade.value, 0, 1)
    this.view.alpha = a
    this.view.visible = a > 0.01
    if (!this.view.visible) return

    if (watching !== this.drawnWatching) this.draw(watching)
    const color = watching ? PALETTE.sting : PALETTE.ink
    const cx = -this.width / 2 + PAD + RING
    this.ring.position.set(cx, 0)
    this.ring
      .clear()
      .circle(0, 0, RING)
      .stroke({ width: 4, color, alpha: 0.15 })
      .moveTo(0, -RING)
      .arc(0, 0, RING, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(left, 0, 1))
      .stroke({ width: 4, color, cap: 'round' })

    const pulse = watching ? 1 + 0.045 * Math.sin(this.time * 9) : 1
    this.view.position.set(x + this.wobble.value * 9, y)
    this.view.scale.set(this.pop.value * pulse)
  }

  private draw(watching: boolean) {
    this.drawnWatching = watching
    const color = watching ? PALETTE.sting : PALETTE.ink
    const w = PAD + RING * 2 + GAP + this.label.width + PAD * 2
    this.width = w
    this.bg
      .clear()
      .roundRect(-w / 2, -HEIGHT / 2, w, HEIGHT, HEIGHT / 2)
      .fill(0xfff6e0)
      .stroke({ width: 3, color })

    const cx = -w / 2 + PAD + RING
    this.label.position.set(cx + RING + GAP + this.label.width / 2, 0)
    this.label.style.fill = color

    // An open eye while the heron watches, a narrowed one while it is still on its way.
    const lid = watching ? 7.5 : 4
    this.eye.position.set(cx, 0)
    this.eye
      .clear()
      .moveTo(-9, 0)
      .quadraticCurveTo(0, -lid * 2, 9, 0)
      .quadraticCurveTo(0, lid * 2, -9, 0)
      .closePath()
      .fill(PALETTE.white)
      .stroke({ width: 2.5, color, join: 'round' })
      .circle(0, 0, watching ? 3.6 : 2.6)
      .fill(color)
  }
}
