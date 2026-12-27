<script setup>
// Tiny isometric staircase: one step per lesson in the category, finished ones in the accent colour.
import { computed } from 'vue'
import { iso, pts } from '../lib/iso'

const props = defineProps({ total: Number, current: Number })
const S = 9
const steps = computed(() =>
  Array.from({ length: props.total }, (_, i) => {
    const x = i * S, h = 6 + i * 5
    const at = (a, b, c) => [x + a, b, c]
    return {
      on: i <= props.current,
      top: pts([at(0, 0, h), at(S, 0, h), at(S, 14, h), at(0, 14, h)]),
      right: pts([at(S, 0, 0), at(S, 14, 0), at(S, 14, h), at(S, 0, h)]),
      left: pts([at(0, 14, 0), at(S, 14, 0), at(S, 14, h), at(0, 14, h)]),
    }
  }),
)
const vb = computed(() => {
  const [x1] = iso(0, 14), [x2] = iso(props.total * S, 0)
  return `${x1 - 2} ${-(6 + props.total * 5) - 6} ${x2 - x1 + 4} ${(props.total * S + 14) / 2 + 6 + props.total * 5 + 10}`
})
</script>

<template>
  <svg class="glyph" :viewBox="vb" aria-hidden="true">
    <g v-for="(s, i) in steps" :key="i" :class="['ibox', s.on ? 't-accent' : 't-stone']">
      <polygon class="f-left" :points="s.left" />
      <polygon class="f-right" :points="s.right" />
      <polygon class="f-top" :points="s.top" />
    </g>
  </svg>
</template>
