<script setup>
import { ref, watch, nextTick, onMounted } from 'vue'
import Icon from './Icon.vue'

const props = defineProps({ steps: Array, current: Number })
const emit = defineEmits(['go'])
const track = ref(null)

const center = async () => {
  await nextTick()
  const el = track.value?.querySelector('.ss-item.on')
  if (el && track.value) {
    const t = track.value
    t.scrollTo({ left: el.offsetLeft - t.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' })
  }
}
watch(() => props.current, center)
onMounted(center)
</script>

<template>
  <div class="strip card-inner">
    <div class="strip-head">
      <span class="eyebrow">In this lesson</span>
      <span class="muted small">Step {{ current + 1 }} of {{ steps.length }}</span>
    </div>
    <div class="strip-row">
      <button class="icon-btn small outline" :disabled="current === 0" aria-label="Previous step" @click="emit('go', current - 1)">
        <Icon name="chevL" :size="16" />
      </button>
      <div ref="track" class="ss-track">
        <button v-for="(s, i) in steps" :key="i" class="ss-item"
          :class="{ on: i === current, past: i < current }" @click="emit('go', i)">
          <span class="ss-line" />
          <span class="ss-dot">{{ i + 1 }}</span>
          <span class="ss-label">{{ s.title }}</span>
        </button>
      </div>
      <button class="icon-btn small outline" :disabled="current === steps.length - 1" aria-label="Next step" @click="emit('go', current + 1)">
        <Icon name="chevR" :size="16" />
      </button>
    </div>
  </div>
</template>
