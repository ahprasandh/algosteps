<script setup>
import { ref, watch, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import Icon from './Icon.vue'
import { store } from '../lib/store'
import { tracks, categories } from '../data/course'
import { lessons } from '../lessons'

const route = useRoute()
const openCats = ref(new Set())
const current = computed(() => route.params.topic)
const trackId = ref('dsa')
const track = computed(() => tracks.find((t) => t.id === trackId.value))
const topicsIn = (tr) => tr.categories.flatMap((c) => c.topics)

watch(
  current,
  (slug) => {
    const c = categories.find((c) => c.topics.some((t) => t.slug === slug))
    if (c) { openCats.value.add(c.key); trackId.value = c.track.id }
    store.drawer = false
  },
  { immediate: true },
)
const toggle = (key) => {
  const s = new Set(openCats.value)
  s.has(key) ? s.delete(key) : s.add(key)
  openCats.value = s
}
const doneIn = (c) => c.topics.filter((t) => store.done.includes(t.slug)).length
const total = computed(() => topicsIn(track.value).length)
const doneCount = computed(() => topicsIn(track.value).filter((t) => store.done.includes(t.slug)).length)
const pct = computed(() => (doneCount.value / total.value) * 100)

const esc = (e) => e.key === 'Escape' && (store.drawer = false)
onMounted(() => window.addEventListener('keydown', esc))
onBeforeUnmount(() => window.removeEventListener('keydown', esc))
watch(() => store.drawer, (v) => document.documentElement.classList.toggle('is-locked', v))
</script>

<template>
  <Transition name="veil"><div v-if="store.drawer" class="veil" @click="store.drawer = false" /></Transition>
  <Transition name="drawer">
    <aside v-if="store.drawer" class="drawer" aria-label="Course contents">
      <div class="drawer-head">
        <Icon name="folder" :size="17" />
        <strong>Course</strong>
        <span class="muted">{{ total }} lessons</span>
        <button class="icon-btn small" aria-label="Close menu" @click="store.drawer = false"><Icon name="close" :size="16" /></button>
      </div>
      <div class="track-tabs" role="tablist">
        <button v-for="tr in tracks" :key="tr.id" role="tab" :aria-selected="tr.id === trackId" class="track-tab"
          :class="{ on: tr.id === trackId }" @click="trackId = tr.id">{{ tr.title }}</button>
      </div>
      <div class="drawer-body">
        <section v-for="c in track.categories" :key="c.key" class="cat">
          <button class="cat-row" :aria-expanded="openCats.has(c.key)" @click="toggle(c.key)">
            <Icon :name="openCats.has(c.key) ? 'chevD' : 'chevR'" :size="14" />
            <Icon name="folder" :size="16" class="cat-ic" :class="{ on: openCats.has(c.key) }" />
            <span class="cat-title">{{ c.num }}. {{ c.title }}</span>
            <span class="muted mono">{{ doneIn(c) }}/{{ c.topics.length }}</span>
          </button>
          <ul v-if="openCats.has(c.key)" class="topic-list">
            <li v-for="t in c.topics" :key="t.slug">
              <RouterLink :to="`/${t.slug}/1`" class="topic" :class="{ on: t.slug === current, soon: !lessons[t.slug] }">
                <Icon :name="store.done.includes(t.slug) ? 'check' : 'doc'" :size="15" />
                <span>{{ t.title }}</span>
                <span v-if="!lessons[t.slug]" class="soon-dot" title="Not written yet" />
              </RouterLink>
            </li>
          </ul>
        </section>
      </div>
      <div class="drawer-foot">
        <span>Progress</span>
        <div class="bar"><div class="bar-fill" :style="{ width: pct + '%' }" /></div>
        <span class="mono muted">{{ doneCount }} / {{ total }}</span>
      </div>
    </aside>
  </Transition>
</template>
