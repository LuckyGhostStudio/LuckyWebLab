// The offline build selects one entry before Vite bundles it.
if (import.meta.env.VITE_WORK === 'Palette') {
  void import('./palette')
} else if (import.meta.env.VITE_WORK === 'Compare' || (import.meta.env.DEV && location.search === '?compare')) {
  void import('./tools')
} else {
  void import('./legacy')
}
