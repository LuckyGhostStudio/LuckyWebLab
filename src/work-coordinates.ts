/** Horizontal pointer position along a work's own axis, for swipe distances.
 * A host can turn the work by a quarter turn. Standalone uses the normal X. */
export function workX({ currentTarget, clientX, clientY }: React.PointerEvent) {
  const turn = Number(getComputedStyle(currentTarget).getPropertyValue('--work-turn'))
  return turn === 1 || turn === -1 ? turn * clientY : clientX
}
