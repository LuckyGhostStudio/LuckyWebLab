import type { ReactNode } from 'react'

// Keep the ink contour independent of hit areas and text length.
export function Paper() {
  return <svg aria-hidden="true" className="tide-paper" viewBox="0 0 560 300" preserveAspectRatio="none">
    <path d="M17 6Q41 4 71 6L118 5Q168 7 204 4T294 5L342 4Q379 6 403 5L460 7Q486 4 539 6Q554 7 553 22L555 51Q552 80 554 111L553 166Q556 191 554 219L555 277Q555 296 537 294L492 295Q439 293 400 295L348 293L305 295Q277 296 260 294L183 295L145 293Q115 296 82 294T20 294Q5 295 6 279L4 246L6 204Q4 182 6 161L5 119L7 94Q5 76 6 52L5 19Q5 7 17 6Z"
      fill="#fcf0df" stroke="#302821" strokeWidth="1.6" vectorEffect="non-scaling-stroke"/>
  </svg>
}

export function Brush({ children }: { children: ReactNode }) {
  return <span className="tide-brush">
    <svg aria-hidden="true" viewBox="0 0 300 82" preserveAspectRatio="none">
      <path d="M5 41Q2 33 12 26C8 16 23 10 31 11Q39 5 56 7Q81 4 96 6L130 4Q145 2 159 5L193 4L201 5Q237 1 246 5C259 4 285 5 285 18Q299 23 294 34Q304 48 286 56Q288 68 272 69Q268 75 238 74L207 76Q197 74 178 77L132 76Q121 79 91 76Q76 79 60 77C47 77 15 82 14 68C-1 67 -1 48 5 41Z"/>
    </svg>
    {children}
  </span>
}

// A single plank spans the board. Both long edges wander, with little
// checks, growth lines and nail heads like the pier underneath.
export function Timber({ rail = false }: { rail?: boolean }) {
  return <svg aria-hidden="true" className={rail ? 'tide-rail' : 'tide-timber'} viewBox="0 0 1448 72" preserveAspectRatio="none"
    stroke="#2e241f" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
    <path fill="#c5ac98" d="M-4 9L43 8Q65 10 88 8L124 9L225 6Q260 5 323 8T407 7L443 9L506 7Q542 9 586 7L622 9L684 7L743 8Q775 9 835 6L913 8Q980 11 1012 8L1083 7L1097 8Q1135 5 1176 7L1216 9L1265 8Q1326 5 1366 8L1452 7V62L1419 63L1347 61Q1330 63 1262 62T1180 64L1114 62L1069 63L996 61Q972 60 902 63L871 61Q807 64 783 62L751 63Q682 60 641 63L569 62L499 64Q475 64 422 61L350 63L310 62L238 64L208 62Q154 64 134 62L66 63Q24 60 -4 63Z"/>
    <path stroke="#806454" strokeWidth="1.7" fill="none" d="M-1 28L46 27L35 30L72 29M111 45L136 46M170 25Q199 23 228 27L256 26M220 27L205 31L237 30M319 50L367 48M404 33Q425 35 453 32T501 33M483 18L516 19M590 50L622 48M807 21L885 20M880 43Q929 40 974 44L991 43M972 44L946 49M1036 22L1062 23M1089 43L1162 42M1288 27L1321 29M1365 46Q1383 43 1451 47"/>
    <path fill="#47332a" stroke="none" d="M-4 45L51 43L22 46L73 46L-4 48ZM1452 22L1402 24L1426 21L1384 21L1452 19Z"/>
    {(rail ? [42,1405] : [91,1354]).map(x => <g key={x} transform={'translate(' + x + ' 35)'}>
      <path d="M-7 2Q-8 -7 0 -7Q8 -6 7 2Q5 8 -2 7Q-7 6 -7 2Z" fill="#a39a92" strokeWidth="2.2"/>
      <path d="M-3 0L1 -3" stroke="#ece2d4" strokeWidth="2"/>
    </g>)}
  </svg>
}


export function CastSign() {
  return <span className="tide-sign">
    <svg viewBox="0 0 174 57" aria-hidden="true" preserveAspectRatio="none" strokeLinejoin="round">
      <path fill="currentColor" stroke="#2a231d" strokeWidth="2.6" d="M10 6Q21 3 33 4L62 5Q109 2 138 4L164 5Q169 5 168 14L170 24L165 26L169 28L168 45Q170 52 158 52L102 53L70 52Q37 54 12 52Q5 52 5 45L4 34L9 32L4 30L5 16Q4 6 10 6Z"/>
      <path fill="none" stroke="#ba7328" strokeWidth="1.45" d="M12 46Q26 48 52 47M118 47L159 46M14 11L38 10M143 10L159 11"/>
    </svg>
    出钩
  </span>
}

export function PowderSign() {
  return <svg className="tide-symbol" viewBox="0 0 96 66" fill="#cb4839" stroke="#231817" strokeWidth="2.9"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path fill="none" d="M62 23Q68 22 72 10C74 2 86 1 87 11L91 13"/>
    <g transform="rotate(-27 48 33)">
      {[[-6, 7], [5, -5], [11, 11]].map(([x, y]) => <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
        <path d="M18 20L66 19C78 20 77 39 68 39L18 40Z"/>
        <path fill="#e56756" d="M17 20C7 20 6 39 17 40C28 40 27 20 17 20Z"/>
        <path fill="#ffdaa1" d="M43 20Q51 29 44 40L50 40Q56 31 49 20Z" strokeWidth="2.1"/>
      </g>)}
    </g>
  </svg>
}
