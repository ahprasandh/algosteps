<script setup>
import Icon from './Icon.vue'
import { fmt } from '../lib/iso'

defineProps({ step: Object, index: Number, total: Number, nextLabel: String, hasNext: Boolean })
const emit = defineEmits(['back', 'next'])
</script>

<template>
  <section class="card step-card">
    <div class="sc-top">
      <span class="eyebrow">Step {{ index + 1 }} / {{ total }}</span>
      <span class="chip">{{ step.tag }}</span>
    </div>
    <Transition name="swap" mode="out-in">
      <div :key="index" class="sc-body">
        <h2>{{ step.title }}</h2>
        <p v-for="(p, i) in step.body" :key="i" v-html="fmt(p)" />
        <div v-if="step.picture" class="picture">
          <Icon name="bulb" :size="17" />
          <div>
            <span class="eyebrow accent">Think of it like</span>
            <p>{{ step.picture }}</p>
          </div>
        </div>
      </div>
    </Transition>
    <div class="sc-foot">
      <button class="btn" :disabled="index === 0" @click="emit('back')"><Icon name="arrowL" :size="16" /> Back</button>
      <button class="btn primary" :disabled="!hasNext" @click="emit('next')">
        <span class="ellipsis">{{ nextLabel }}</span> <Icon name="arrowR" :size="16" />
      </button>
    </div>
  </section>
</template>
