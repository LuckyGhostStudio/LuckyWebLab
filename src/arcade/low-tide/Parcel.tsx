import type { Gift } from './supplies'

// The counter, unboxing and rail share the same two ink drawings.
function Trinket({ gift }: { gift: Gift }) {
  return <g stroke="#352a26" strokeWidth="3.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
    {gift === 'feather' ? <>
      <path fill="#fff9e9" d="M-28 36Q-55 -3 -18 -26L-17 -16L-10 -34Q12 -46 48 -48Q43 -21 27 -2L9 1L21 6Q5 32 -28 36Z"/>
      <path d="M-40 52Q-12 6 26 -28M-11 11L-14 -5M4 -4L14 -5"/>
    </> : <g transform="rotate(-9)">
      <path d="M-58 -24L-27 -10Q14 -47 54 -3Q25 37 -25 10L-55 25L-49 0Z" fill="#86bebb"/>
      <path d="M-23 3Q10 12 51 -5Q23 33 -23 9Z" fill="#fff0cc" stroke="none"/>
      <path d="M20 -17Q7 -5 19 14M0 -4l-18 2 13 8M-8 -22L5 -34L20 -21"/>
      <ellipse cx="31" cy="-6" rx="3.6" ry="3.6" fill="#352a26" stroke="none"/>
    </g>}
  </g>
}

export function GiftIcon({ gift }: { gift: Gift }) {
  return <svg viewBox="-63 -56 126 112" aria-hidden="true"><Trinket gift={gift}/></svg>
}

export function Carton({ opened, unpack }: { opened?: Gift; unpack: boolean }) {
  return <svg aria-hidden="true" className="tide-carton" viewBox="-144 -151 288 266"
    fill="none" stroke="#362a25" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="-2" cy="1" rx="117" ry="12" stroke="none" fill="#6a432c48"/>
    <path d="M-102 -118L-44 -142L103 -120L95 -4L-51 3L-102 -20Z" fill="#ac714a"/>
    <path d="M-100 -118L-50 -144L101 -121L-44 -95Z" fill="#69432d"/>
    <path d="M-46 -97L104 -119L100 -7L-47 4Z" fill="#e7b77d"/>
    <path d="M-74 -50L-62 -56M-78 -39L-61 -45M72 -22L88 -25" stroke="#815434" strokeWidth="2.8"/>
    <path d="M-14 -81L62 -88L66 -21L-8 -14Z" fill="#fff7df" strokeWidth="2.4"/>
    <path d="M7 -60C7 -84 54 -85 40 -57Q21 -45 25 -38" strokeWidth="7"/>
    <circle cx="25" cy="-28" r="4" fill="#362a25" stroke="none"/>
    {opened || unpack ? <>
      <g className="tide-flaps">
        <path d="M-50 -144L-83 -190L64 -174L102 -121Z" fill="#f2c38f"/>
        <path d="M3 -138L-21 -183L12 -180L39 -130Z" fill="#ffe8b2" stroke="#966238" strokeWidth="2"/>
        <path d="M-103 -116L-47 -96L-88 -64L-144 -92Z" fill="#dba06f"/>
        <path d="M-46 -96L103 -119L140 -91L-10 -65Z" fill="#f4cd97"/>
      </g>
      {opened && <g transform="translate(0 -145) scale(1.1)"><Trinket gift={opened}/></g>}
    </> : <g transform="translate(90 -150) rotate(7)">
      <g className="tide-new">
        <path fill="#b4462f" d="M-64 -36L58 -35L62 28L24 30L-62 31Z"/>
        <text x="0" y="11" fill="#fff5d2" stroke="none" textAnchor="middle" style={{ fontSize: '44px' }}>新到</text>
      </g>
    </g>}
    {!opened && <g className="tide-lid">
      <path d="M-109 -121L-56 -151L107 -124L106 -103L-45 -82L-111 -105Z" fill="#cb9561"/>
      <path d="M-109 -123L-55 -152L107 -124L-45 -101Z" fill="#edc399"/>
      <path d="M-31 -149L2 -145L34 -111L34 -95L27 -99L20 -92L12 -97L6 -91L2 -109Z" fill="#ffe7b2" stroke="#8e643a" strokeWidth="2"/>
      <path d="M-44 -101L-45 -83"/>
    </g>}
  </svg>
}

export function Reveal({ gift }: { gift: Gift }) {
  return <svg aria-hidden="true" className="tide-reveal" viewBox="0 0 1448 1086">
    {gift === 'fish' && <path className="tide-notice" d="M433 97L450 77M442 112L471 111M439 125L458 137"
      fill="none" stroke="#ac442b" strokeWidth="6" strokeLinecap="round"/>}
    <g transform="translate(744 492)"><g className="tide-lift">
      <path d="M-99 -42L-125 -62M-77 -70L-91 -98M96 28L118 38M80 55L101 78"
        fill="none" stroke="#fff6cc" strokeWidth="9" strokeLinecap="round"/>
      <g transform="scale(1.58)"><Trinket gift={gift}/></g>
    </g></g>
  </svg>
}
