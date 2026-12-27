<script setup>
import { computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { findTopic, nextTopic, allTopics } from '../data/course'
import { lessons } from '../lessons'
import { markDone } from '../lib/store'
import { brand } from '../config'
import StepStrip from '../components/StepStrip.vue'
import StepCard from '../components/StepCard.vue'
import CodeCard from '../components/CodeCard.vue'
import StateCard from '../components/StateCard.vue'
import LessonGlyph from '../components/LessonGlyph.vue'
import Icon from '../components/Icon.vue'
import UniversalScene from '../scenes/UniversalScene.vue'

const props = defineProps({ topic: String, step: String })
const router = useRouter()

const info = computed(() => findTopic(props.topic))
const lesson = computed(() => lessons[props.topic])
const steps = computed(() => lesson.value?.steps || [])
const idx = computed(() => {
  const s = parseInt(props.step || '1', 10) || 1
  return Math.min(Math.max(s, 1), Math.max(steps.value.length, 1)) - 1
})
const cur = computed(() => steps.value[idx.value])
const upNext = computed(() => nextTopic(props.topic))
const isLast = computed(() => idx.value === steps.value.length - 1)
const written = computed(() => allTopics.filter((t) => lessons[t.slug]))

const allScenes = computed(() => steps.value.map((s) => s.scene || []))
// Panels: classic lessons use panel(state) functions; data lessons put rows on each step.
const panelRows = computed(() => {
  const l = lesson.value, s = cur.value
  if (!l || !s) return []
  if (typeof l.panel === 'function') return l.panel(s.state)
  return s.panel || []
})
const panelTitle = computed(() => {
  const l = lesson.value, s = cur.value
  if (!l || !s) return ''
  if (typeof l.panelTitle === 'function') return l.panelTitle(s.state)
  return s.panelTitle || l.panelTitle || 'State'
})

const nextLabel = computed(() => {
  if (!isLast.value) return `Next: ${steps.value[idx.value + 1].title}`
  return upNext.value ? `Next lesson: ${upNext.value.title}` : 'Course complete'
})

const go = (i) => {
  if (i < 0 || i >= steps.value.length) return
  router.replace(`/${props.topic}/${i + 1}`)
}
const next = () => {
  if (!isLast.value) go(idx.value + 1)
  else if (upNext.value) router.push(`/${upNext.value.slug}/1`)
}

watch([idx, lesson], () => { if (lesson.value && isLast.value) markDone(props.topic) }, { immediate: true })
watch(info, (v) => { if (!v) router.replace('/') }, { immediate: true })
watch(
  () => info.value?.topic.title,
  (t) => { document.title = t ? `${t} · ${brand.word} ${brand.pill}` : `${brand.word} ${brand.pill}` },
  { immediate: true },
)

const onKey = (e) => {
  if (/input|textarea/i.test(document.activeElement?.tagName) || !lesson.value) return
  if (e.key === 'ArrowRight') next()
  if (e.key === 'ArrowLeft') go(idx.value - 1)
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <main v-if="info" class="layout">
    <section class="card lesson">
      <header class="lesson-head">
        <h1>{{ info.topic.title }}</h1>
        <div class="meta">
          <div class="meta-text">
            <div class="cat-badge"><span class="num">{{ info.category.num }}</span>{{ info.category.title }}</div>
            <div class="eyebrow">Lesson {{ info.index + 1 }} of {{ info.category.topics.length }}</div>
          </div>
          <LessonGlyph :total="info.category.topics.length" :current="info.index" />
        </div>
      </header>

      <template v-if="lesson">
        <component :is="lesson.scene" v-if="lesson.scene" :state="cur.state" />
        <UniversalScene v-else :state="cur.scene" :all="allScenes" />
        <StepStrip :steps="steps" :current="idx" @go="go" />
      </template>
      <div v-else class="soon-stage">
        <div class="soon-box">
          <span class="chip">Coming soon</span>
          <h2>This lesson isn’t written yet</h2>
          <p>Add <code>src/lessons/{{ info.topic.slug }}.js</code> and a scene, then register it in <code>src/lessons/index.js</code>.</p>
          <RouterLink v-if="upNext" class="btn" :to="`/${upNext.slug}/1`">Skip to {{ upNext.title }} <Icon name="arrowR" :size="16" /></RouterLink>
        </div>
      </div>
    </section>

    <aside v-if="lesson" class="side">
      <StepCard :step="cur" :index="idx" :total="steps.length" :next-label="nextLabel" :has-next="!isLast || !!upNext"
        @back="go(idx - 1)" @next="next" />
      <CodeCard :lines="lesson.code" :hot="cur.lines" />
      <StateCard v-if="panelRows.length" :title="panelTitle" :rows="panelRows" />
    </aside>
    <aside v-else class="side">
      <section class="card state-card">
        <h3 class="card-title">Ready to read</h3>
        <ul class="rows">
          <li v-for="t in written" :key="t.slug">
            <RouterLink :to="`/${t.slug}/1`" class="row link">
              <span class="row-label">{{ t.title }}</span>
              <span class="row-sub">{{ t.category.title }}</span>
              <Icon name="arrowR" :size="15" />
            </RouterLink>
          </li>
        </ul>
      </section>
    </aside>
  </main>
</template>
