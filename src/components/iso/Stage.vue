<script setup>
// The drawing surface every scene renders into: isometric floor grid + shared SVG defs.
import { iso } from '../../lib/iso'

defineProps({ viewBox: { type: String, default: '-250 -150 500 330' } })

const R = 640, STEP = 32
const grid = []
for (let k = -R; k <= R; k += STEP) {
  const a = iso(k, -R), b = iso(k, R), c = iso(-R, k), d = iso(R, k)
  grid.push([a, b], [c, d])
}
</script>

<template>
  <div class="stage">
    <svg class="stage-svg" :viewBox="viewBox" preserveAspectRatio="xMidYMid meet">
      <defs>
        <pattern id="hatch" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
          <rect width="6" height="6" style="fill: var(--acc-l)" />
          <rect width="2.2" height="6" style="fill: var(--acc-top)" />
        </pattern>
        <marker id="arrowhead" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" style="fill: var(--accent)" />
        </marker>
        <marker id="arrowhead-muted" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" style="fill: var(--ink-3)" />
        </marker>
      </defs>
      <g class="floor">
        <line v-for="(l, i) in grid" :key="i" :x1="l[0][0]" :y1="l[0][1]" :x2="l[1][0]" :y2="l[1][1]" />
      </g>
      <slot />
    </svg>
  </div>
</template>
