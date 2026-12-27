<script setup>
// One isometric block. The geometry is drawn at the origin and the <g> is moved with a CSS
// transform, so position changes between steps animate smoothly.
import { computed } from 'vue'
import { iso, pts } from '../../lib/iso'

const props = defineProps({
  x: { type: Number, default: 0 },
  y: { type: Number, default: 0 },
  z: { type: Number, default: 0 },
  w: { type: Number, default: 20 },
  d: { type: Number, default: 20 },
  h: { type: Number, default: 20 },
  tone: { type: String, default: 'stone' }, // stone | accent | blush | ghost
  hatch: Boolean,
})

const pos = computed(() => iso(props.x, props.y, props.z))
const top = computed(() => { const { w, d, h } = props; return pts([[0, 0, h], [w, 0, h], [w, d, h], [0, d, h]]) })
const right = computed(() => { const { w, d, h } = props; return pts([[w, 0, 0], [w, d, 0], [w, d, h], [w, 0, h]]) })
const left = computed(() => { const { w, d, h } = props; return pts([[0, d, 0], [w, d, 0], [w, d, h], [0, d, h]]) })
</script>

<template>
  <g class="ibox" :class="'t-' + tone" :style="{ transform: `translate(${pos[0]}px, ${pos[1]}px)` }">
    <polygon class="f-left" :points="left" />
    <polygon class="f-right" :points="right" />
    <template v-if="hatch">
      <polygon class="f-hatch" :points="left" />
      <polygon class="f-hatch" :points="right" />
    </template>
    <polygon class="f-top" :points="top" />
    <slot />
  </g>
</template>
