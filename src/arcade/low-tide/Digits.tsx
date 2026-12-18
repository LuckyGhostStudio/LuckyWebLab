import { glyphs } from './numerals'

export function Digits({ value }: { value: number }) {
  const digits = String(value)
  return <svg className="tide-number" aria-hidden="true" viewBox={'0 0 ' + digits.length * 25 + ' 34'}
    width={digits.length * .735 + 'em'} height="1em" fill="none" stroke="currentColor"
    strokeWidth="3.15" strokeLinejoin="round" strokeLinecap="round">
    {[...digits].map((d, i) => <path key={i} transform={'translate(' + (1 + i * 25) + ' 0)'} d={glyphs[Number(d)]}/>)}
  </svg>
}
