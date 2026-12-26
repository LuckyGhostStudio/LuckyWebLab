import { type Ink, sin, cos, ink, bone, PI } from '../trial/ink.ts'
import { type Winch, platformY } from './stage.ts'
import { plume } from './steam.ts'

const steel = '#526074',
  dark = '#0c1527',
  copper = '#ae603d'

// A shared connecting rod links the two cranks. The existing wheel angle
// drives this animation, so it follows the winding and firing cycles.
function drive(b: Ink, w: Winch) {
  b.at(259, 196)
  const dead = w.phase === 'depart'
  const angle = w.rotation * 3
  b.block(-4, -15, 220, 31, dark)
  for (let i = 0; i < 26; i++) b.block(i * 8, -10, 4, 20, dead ? '#27263b' : '#61373b')
  for (const x of [14, 178]) {
    b.oval(x, 0, 15, 15, ink)
    b.oval(x, 0, 13, 13, steel)
    b.oval(x, 0, 11, 11, dark)
    for (let k = 0; k < 6; k++) {
      const a = angle + (k * PI) / 3
      b.bar(x, 0, x + 10 * cos(a), 10 * sin(a), 3, '#754742')
    }
    b.oval(x, 0, 5, 5, copper)
    b.block(x - 2, -2, 4, 4, ink)
  }
  b.at(14 + cos(angle) * 8, sin(angle) * 8)
  b.block(0, -3, 164, 7, ink)
  b.block(0, -2, 164, 5, steel)
  b.block(0, -2, 164, 1, dead ? '#657380' : '#c99a71')
  for (const x of [0, 164]) {
    b.oval(x, 0, 5, 5, dark)
    b.oval(x, 0, 3, 3, '#8c7974')
    b.block(x - 1, -1, 2, 2, ink)
  }
  b.end()
  for (const x of [47, 127]) {
    b.block(x, -16, 22, 33, dark)
    b.block(x + 2, -15, 17, 32, steel)
    b.block(x + 4, -15, 13, 32, '#253047')
    for (let j = 0; j < 4; j++) b.block(x + 6, -10 + j * 6, 9, 3, dead ? '#48333b' : '#c2673a')
  }
  b.end()
}

function bayDoor(b: Ink, age: number, sky: HTMLCanvasElement) {
  // The view through the exit is the same bay and sunset as the first pier.
  const lift = Math.min(1, Math.max(0, (age - 24) / 70))
  const rise = Math.round(127 * lift * lift * (3 - 2 * lift))
  const bottom = platformY - rise
  b.at(268, 0)
  if (rise) {
    b.c.drawImage(sky, 0, 24, 220, 127, 0, 43, 220, 127)
    b.block(0, 43, 220, 127, '#ff99432c')
    for (let x = 0; x < 220; x += 17) {
      b.block(x, 145, 2, 24, ink)
      b.bar(x, 147, x + 17, 163, 2, ink)
    }
    b.block(0, 145, 220, 2, ink)
    b.block(0, 154, 220, 1, '#713e42')
    b.poly('#ffaf6925', [0, bottom, 108, bottom, 30, 170, -56, 170])
    b.poly('#ffce7821', [124, bottom, 145, bottom, 67, 170, 46, 170])
  }
  for (let y = bottom - 11; y > 16; y -= 10) {
    b.block(0, y - 10, 220, 10, dark)
    b.block(0, y - 9, 220, 7, '#343248')
    b.block(0, y - 9, 220, 1, '#66505b')
    for (let x = 24; x < 215; x += 53) b.block(x, y - 8, 3, 3, ink)
  }
  b.block(0, 0, 220, 24, dark)
  b.block(0, 20, 220, 3, steel)
  b.block(0, bottom - 12, 220, 12, ink)
  for (let x = 0; x < 214; x += 16) b.bar(x + 2, bottom - 4, x + 7, bottom - 9, 5, '#b47447')
  b.block(0, bottom - 1, 220, 1, rise ? bone : steel)
  b.block(-9, 0, 12, 170, dark)
  b.block(-7, 0, 4, 170, steel)
  b.block(-2, 0, 2, 170, copper)
  for (let i = 0; i < 7; i++) b.block(-10, 8 + i * 23, 13, 5, '#323345')
  if (rise) {
    b.block(-3, bottom, 1, rise, '#ffa661')
    b.block(-57, 171, 280, 2, '#ffb77165')
  }
  b.end()
}

export function machineRoom(b: Ink, w: Winch, t: number, sky: HTMLCanvasElement) {
  const dead = w.phase === 'depart'
  drive(b, w)
  bayDoor(b, dead ? w.age : 0, sky)
  // A dust-lit service lamp and a pair of pressure relief ports.
  b.at(0, 0)
  b.block(160, 0, 2, 40, dark)
  b.block(152, 37, 18, 5, dark)
  b.block(154, 41, 14, 2, dead ? '#564346' : '#f7c282')
  if (!dead) {
    b.poly('#ffd59412', [154, 43, 168, 43, 208, 156, 114, 156])
    for (let i = 0; i < 12; i++) {
      const a = (t + i * 29) % 103
      b.block(160 + sin(i * 3.83) * (0.16 * a + 6) + sin(t * 0.025 + i) * 3, 46 + a, 1, 1, '#ffcf8c88')
    }
  }
  for (const x of [25, 224]) {
    const side = x === 25 ? 1 : -1
    b.at(x, 26)
    b.c.scale(side, 1)
    b.block(-6, -26, 12, 32, dark)
    b.block(-4, -26, 7, 29, copper)
    b.block(-4, -26, 1, 27, '#d59c70')
    b.block(-6, -12, 11, 4, steel)
    b.block(0, -5, 17, 11, ink)
    b.block(-4, -3, 19, 6, copper)
    b.block(2, -3, 13, 1, '#edaf6c')
    b.block(12, -6, 4, 12, steel)
    if (dead) {
      if (w.age < 94) plume(b, 17, 0, w.age, 1)
    } else plume(b, 17, 0, t + x, 1)
    b.end()
  }
  b.end()
}
