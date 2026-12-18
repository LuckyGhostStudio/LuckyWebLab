// The offline build selects one entry before Vite bundles it.
if (import.meta.env.VITE_WORK === 'Palette' || import.meta.env.VITE_WORK === 'Compare') {
  void import('./tools')
} else {
  void import('./legacy')
}
