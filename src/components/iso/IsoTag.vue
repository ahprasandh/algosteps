<script setup>
// A floating label pinned to a world point by a short leader line.
import { computed } from 'vue'
import { iso } from '../../lib/iso'

const props = defineProps({
  at: { type: Array, required: true }, // [x, y, z]
  text: { type: [String, Number], required: true },
  dx: { type: Number, default: 40 },
  dy: { type: Number, default: 0 },
  tone: { type: String, default: 'dark' }, // dark | accent | quiet
})
const pos = computed(() => iso(...props.at))
const width = computed(() => String(props.text).length * 6.6 + 18)
// Label sits right of the leader when dx > 0, left when dx < 0, centred when dx = 0.
const rx = computed(() => (props.dx > 0 ? 0 : props.dx < 0 ? -width.value : -width.value / 2))
</script>

<template>
  <g class="itag" :class="'tag-' + tone" :style="{ transform: `translate(${pos[0]}px, ${pos[1]}px)` }">
    <line class="lead" x1="0" y1="0" :x2="dx" :y2="dy" />
    <circle class="pin" r="2.6" />
    <g :transform="`translate(${dx}, ${dy})`">
      <rect :x="rx" y="-10.5" :width="width" height="21" rx="5" />
      <text :x="rx + width / 2" y="4" text-anchor="middle">{{ text }}</text>
    </g>
  </g>
</template>
