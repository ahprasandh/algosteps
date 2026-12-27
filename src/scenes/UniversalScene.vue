<script setup>
// Renders any data-driven lesson step. `state` is the current step's layer list; `all` is every
// step's layer list, used to pick one viewBox for the whole lesson so the camera never jumps.
import { computed } from 'vue'
import Stage from '../components/iso/Stage.vue'
import IsoBox from '../components/iso/IsoBox.vue'
import IsoTag from '../components/iso/IsoTag.vue'
import { iso } from '../lib/iso'
import { buildScene, bounds } from './engine/build.js'

const props = defineProps({
  state: { type: Array, default: () => [] },
  all: { type: Array, default: () => [] },
})

const model = computed(() => buildScene(props.state))
const viewBox = computed(() => {
  const models = (props.all.length ? props.all : [props.state]).map((s) => buildScene(s))
  let [x, y, w, h] = bounds(models)
  const pad = 28
  x -= pad; y -= pad; w += pad * 2; h += pad * 2
  // keep a sensible minimum so tiny scenes are not blown up
  const minW = 420, minH = 280
  if (w < minW) { x -= (minW - w) / 2; w = minW }
  if (h < minH) { y -= (minH - h) / 2; h = minH }
  return `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`
})
const topText = (b) => { const [x, y] = iso(b.w / 2, b.d / 2, b.h); return [x, y + 4] }
const marker = (l) => (!l.arrow ? null : /accent/.test(l.cls) ? 'url(#arrowhead)' : 'url(#arrowhead-muted)')
const chipW = (t) => t.length * 6.5 + 12
</script>

<template>
  <Stage :view-box="viewBox">
    <path v-for="l in model.under" :key="l.key" class="conn" :class="l.cls" :d="l.d" :style="{ d: `path('${l.d}')` }"
      :marker-end="marker(l)" />
    <text v-for="t in model.floor" :key="t.key" class="ftext" :class="t.cls" :x="t.x" :y="t.y" :text-anchor="t.anchor">{{ t.text }}</text>
    <IsoBox v-for="b in model.boxes" :key="b.key" class="pop" :class="{ 'is-dim': b.tone === 'dim' }" :x="b.x" :y="b.y" :z="b.z"
      :w="b.w" :d="b.d" :h="b.h" :tone="b.tone === 'dim' ? 'stone' : b.tone" :hatch="b.hatch">
      <text v-if="b.text !== ''" class="box-val" :class="{ small: b.small, light: b.tone === 'dark' }" :x="topText(b)[0]" :y="topText(b)[1]">{{ b.text }}</text>
    </IsoBox>
    <text v-for="t in model.late" :key="t.key" class="ftext late" :class="t.cls" :x="t.x" :y="t.y" :text-anchor="t.anchor">{{ t.text }}</text>
    <path v-for="l in model.over" :key="l.key" class="conn" :class="l.cls" :d="l.d" :style="{ d: `path('${l.d}')` }"
      :marker-end="marker(l)" />
    <g v-for="c in model.chips" :key="c.key" class="chip-g" :class="c.cls" :style="{ transform: `translate(${c.x}px, ${c.y}px)` }">
      <rect :x="-chipW(c.text) / 2" y="-9" :width="chipW(c.text)" height="18" rx="5" />
      <text y="3.5" text-anchor="middle">{{ c.text }}</text>
    </g>
    <IsoTag v-for="t in model.tags" :key="t.key" :at="t.at" :text="t.text" :tone="t.tone" :dx="t.dx" :dy="t.dy" />
  </Stage>
</template>
