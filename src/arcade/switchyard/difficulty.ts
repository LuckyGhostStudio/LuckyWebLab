// All times are simulation ticks at 60 Hz. A zero protection override
// keeps the original revival timing for each stage.
export const classic = {
  lifeBoxes: false,
  enemySpeed: 1,
  target: 1,
  pickup: 1,
  keepGun: false,
  protection: 0,
  warningLead: 0,
  steamGrace: 0,
  cableGrace: 0,
}

export const relaxed: typeof classic = {
  lifeBoxes: true,
  enemySpeed: 0.85,
  target: 0.85,
  pickup: 1.3,
  keepGun: true,
  protection: 180,
  warningLead: 9,
  steamGrace: 2,
  cableGrace: 4,
}
