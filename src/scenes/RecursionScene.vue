<script setup>
// The call stack as a pile of plates. The top plate is the running call.
import Stage from '../components/iso/Stage.vue'
import IsoBox from '../components/iso/IsoBox.vue'
import IsoTag from '../components/iso/IsoTag.vue'
import { iso } from '../lib/iso'

defineProps({ state: { type: Object, required: true } })
const W = 150, D = 100, H = 16, GAP = 26, BASE = 10
const label = iso(W / 2 + 10, D + 40, 0)
</script>

<template>
  <Stage view-box="-150 -150 460 320">
    <IsoBox :x="-16" :y="-16" :w="W + 32" :d="D + 32" :h="BASE" tone="blush" hatch />
    <text class="floor-label" :x="label[0]" :y="label[1]">CALL STACK</text>
    <TransitionGroup tag="g" name="frame">
      <g v-for="(f, i) in state.frames" :key="f.n">
        <IsoBox :x="0" :y="0" :z="BASE + i * GAP" :w="W" :d="D" :h="H"
          :tone="i === state.frames.length - 1 ? 'accent' : 'stone'" />
      </g>
    </TransitionGroup>
    <TransitionGroup tag="g" name="frame">
      <IsoTag v-for="(f, i) in state.frames" :key="'t' + f.n" :at="[W, D / 2, BASE + i * GAP + H / 2]" :dx="54" :dy="0"
        :text="f.ret != null ? `fact(${f.n}) → ${f.ret}` : `fact(${f.n})`"
        :tone="i === state.frames.length - 1 ? 'accent' : 'dark'" />
    </TransitionGroup>
    <Transition name="frame">
      <g v-if="state.result != null">
        <IsoBox :x="W / 2 - 22" :y="D / 2 - 22" :z="BASE" :w="44" :d="44" :h="44" tone="accent" hatch />
        <IsoTag :at="[W / 2, D / 2, BASE + 44]" :dx="0" :dy="-40" :text="`result = ${state.result}`" tone="accent" />
      </g>
    </Transition>
  </Stage>
</template>
