<script setup>
// An array split level by level. Each row is one level of the recursion, closer rows are deeper.
import { computed } from 'vue'
import Stage from '../components/iso/Stage.vue'
import IsoBox from '../components/iso/IsoBox.vue'
import IsoTag from '../components/iso/IsoTag.vue'
import { iso } from '../lib/iso'

const props = defineProps({ state: { type: Object, required: true } })
const VALUES = [3, 8, 2, 5, 7, 1, 4, 6]
const C = 20, P = 24, GAP = 18, ROW = 58, PLATE = 4

const levels = computed(() =>
  [0, 1, 2, 3].map((L) => {
    const size = 8 >> L
    const count = 1 << L
    const total = 8 * P - (P - C) + (count - 1) * GAP
    const off = -total / 2
    const y = L * ROW
    const groups = Array.from({ length: count }, (_, g) => {
      const x = off + g * size * P + g * GAP
      const vals = VALUES.slice(g * size, g * size + size)
      return { g, x, w: size * P - (P - C), vals, sum: vals.reduce((a, b) => a + b, 0) }
    })
    return { L, y, groups, shown: L < props.state.levels, active: props.state.active === L }
  }),
)
const top = (x, y) => { const [sx, sy] = iso(x + C / 2, y + C / 2, PLATE + C); return [sx, sy + 4] }
</script>

<template>
  <Stage view-box="-330 -150 520 360">
    <g v-for="lv in levels" :key="lv.L" class="grp" :class="{ hidden: !lv.shown }">
      <g v-for="gr in lv.groups" :key="gr.g">
        <IsoBox :x="gr.x - 4" :y="lv.y - 4" :w="gr.w + 8" :d="C + 8" :h="PLATE" :tone="lv.active ? 'blush' : 'stone'" />
        <template v-for="(v, k) in gr.vals" :key="k">
          <IsoBox :x="gr.x + k * P" :y="lv.y" :z="PLATE" :w="C" :d="C" :h="C" :tone="lv.active ? 'accent' : 'stone'" />
          <text class="cube-val" :x="top(gr.x + k * P, lv.y)[0]" :y="top(gr.x + k * P, lv.y)[1]">{{ v }}</text>
        </template>
      </g>
    </g>
    <template v-for="lv in levels" :key="'s' + lv.L">
      <template v-if="state.sums.includes(lv.L)">
        <IsoTag v-for="gr in lv.groups" :key="gr.g" :at="[gr.x + gr.w / 2, lv.y + C / 2, PLATE + C]" :dx="0" :dy="-30"
          :text="`Σ ${gr.sum}`" :tone="state.sums[state.sums.length - 1] === lv.L ? 'accent' : 'quiet'" />
      </template>
    </template>
  </Stage>
</template>
