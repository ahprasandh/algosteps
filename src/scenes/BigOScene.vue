<script setup>
// Four slabs of cubes, one cube per operation: O(n²), O(n), O(log n), O(1).
import { computed } from 'vue'
import Stage from '../components/iso/Stage.vue'
import IsoBox from '../components/iso/IsoBox.vue'
import IsoTag from '../components/iso/IsoTag.vue'

const props = defineProps({ state: { type: Object, required: true } })

const P = 18, C = 14, B = 6, N = 8 // pitch, cube, base height, layout is fixed for n = 8
const Y = { n2: 0 }
Y.lin = N * P + 4 + 34
Y.log = Y.lin + P + 4 + 30
Y.one = Y.log + P + 4 + 30

const groups = computed(() => {
  const { n, show, hot } = props.state
  const lg = Math.round(Math.log2(n))
  const defs = [
    { key: 'n2', label: 'O(n²)', count: n * n, cols: n, rows: n },
    { key: 'lin', label: 'O(n)', count: n, cols: n, rows: 1 },
    { key: 'log', label: 'O(log n)', count: lg, cols: lg, rows: 1 },
    { key: 'one', label: 'O(1)', count: 1, cols: 1, rows: 1 },
  ]
  return defs.map((d) => {
    const y = Y[d.key]
    const cubes = []
    for (let j = 0; j < d.rows; j++)
      for (let i = 0; i < d.cols; i++) cubes.push({ id: `${i}-${j}`, x: i * P + 4, y: y + j * P + 4 })
    return {
      ...d, y, cubes,
      w: d.cols * P + 4,
      d: d.rows * P + 4,
      shown: show.includes(d.key),
      hot: hot === d.key,
      dim: !!hot && hot !== d.key,
    }
  })
})
</script>

<template>
  <Stage view-box="-300 -70 540 330">
    <g v-for="g in groups" :key="g.key" class="grp" :class="{ hidden: !g.shown, dim: g.dim }">
      <IsoBox :x="0" :y="g.y" :w="g.w" :d="g.d" :h="B" :tone="g.hot ? 'blush' : 'stone'" :hatch="g.hot" />
      <IsoBox v-for="c in g.cubes" :key="c.id" class="pop" :x="c.x" :y="c.y" :z="B" :w="C" :d="C" :h="C"
        :tone="g.hot ? 'accent' : 'stone'" />
    </g>
    <template v-for="g in groups" :key="'t' + g.key">
      <IsoTag v-if="g.shown" :at="[g.w, g.y + g.d / 2, B]" :dx="42" :dy="8"
        :text="state.input ? `n = ${state.n}` : `${g.label} · ${g.count}`"
        :tone="g.hot ? 'accent' : g.dim ? 'quiet' : 'dark'" />
    </template>
  </Stage>
</template>
