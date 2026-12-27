<script setup>
// A strip of eight memory cells with addresses, variable names and an optional pointer arc.
import { computed } from 'vue'
import Stage from '../components/iso/Stage.vue'
import IsoBox from '../components/iso/IsoBox.vue'
import IsoTag from '../components/iso/IsoTag.vue'
import { iso } from '../lib/iso'

const props = defineProps({ state: { type: Object, required: true } })
const W = 36, P = 42, BASE = 8, H = 10, TOP = BASE + H

const val = (i) => { const [x, y] = iso(i * P + W / 2, W / 2, TOP); return [x, y + 4] }
const addr = (i) => iso(i * P + W / 2, W + 20, 0)

const arc = computed(() => {
  const p = props.state.ptr
  if (!p) return null
  const [fx, fy] = iso(p.from * P + W / 2, W / 2, TOP + 2)
  const [tx, ty] = iso(p.to * P + W / 2, W / 2, TOP + 2)
  return `M${fx} ${fy - 8} Q${(fx + tx) / 2} ${Math.min(fy, ty) - 95} ${tx} ${ty - 8}`
})
const toneOf = (c, i) => (props.state.hot.includes(i) ? 'accent' : c.name ? 'blush' : 'stone')
</script>

<template>
  <Stage view-box="-80 -150 400 350">
    <IsoBox :x="-8" :y="-8" :w="7 * P + W + 16" :d="W + 16" :h="BASE" tone="stone" />
    <g v-for="(c, i) in state.cells" :key="i">
      <IsoBox :x="i * P" :y="0" :z="BASE" :w="W" :d="W" :h="H" :tone="toneOf(c, i)" :hatch="state.hot.includes(i)" />
      <text class="cell-val" :class="{ small: String(c.v).length > 3 }" :x="val(i)[0]" :y="val(i)[1]">{{ c.v }}</text>
      <text class="cell-addr" :class="{ on: state.hot.includes(i) }" :x="addr(i)[0]" :y="addr(i)[1]">{{ 200 + i }}</text>
    </g>
    <path v-if="arc" :key="arc" class="ptr-arc draw" :d="arc" marker-end="url(#arrowhead)" />
    <template v-for="(c, i) in state.cells" :key="'n' + i">
      <IsoTag v-if="c.name" :at="[i * P + W / 2, W / 2, TOP]" :dx="0" :dy="-44" :text="c.name"
        :tone="state.hot.includes(i) ? 'accent' : 'dark'" />
    </template>
  </Stage>
</template>
