// Isometric projection. World axes: x runs to the lower-right, y to the lower-left, z straight up.
export const COS = Math.cos(Math.PI / 6)

export const iso = (x, y, z = 0) => [(x - y) * COS, (x + y) * 0.5 - z]

export const pts = (list) => list.map((p) => iso(...p).map((v) => v.toFixed(2)).join(',')).join(' ')

// Very small inline formatter for lesson text: **bold** and `code`.
export const fmt = (s = '') =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
