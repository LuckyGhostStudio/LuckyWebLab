// Narrow, slightly uneven numerals to match the lettering on the paper
// tags. A shared baseline keeps the timer from jumping as the value changes.
const glyphs = [
  'M12 3C3 2 1 17 4 25Q6 32 13 30C22 29 22 4 12 3Z',
  'M5 10L12 3L11 29M5 30L18 30',
  'M3 10C6 -1 20 1 18 11Q17 17 3 30L20 29',
  'M3 4L19 3L9 15C25 11 22 33 8 30L3 27',
  'M14 3L2 21L21 20M15 10L14 30',
  'M19 3L6 4L4 15C14 9 22 14 18 25Q13 34 3 28',
  'M16 3C3 9 -2 32 12 30C21 29 23 11 6 16',
  'M3 5L20 3Q12 16 9 30',
  'M12 16C-3 9 8 1 14 3C22 5 18 12 10 16C-2 22 3 31 12 30C22 29 23 20 12 16Z',
  'M6 30C17 20 26 2 12 3C1 3 -1 22 16 16',
]

export function Digits({ value }: { value: number }) {
  const digits = String(value)
  return <svg className="tide-number" aria-hidden="true" viewBox={'0 0 ' + digits.length * 25 + ' 34'}
    width={digits.length * .735 + 'em'} height="1em" fill="none" stroke="currentColor"
    strokeWidth="3.15" strokeLinejoin="round" strokeLinecap="round">
    {[...digits].map((d, i) => <path key={i} transform={'translate(' + (1 + i * 25) + ' 0)'} d={glyphs[Number(d)]}/>)}
  </svg>
}
