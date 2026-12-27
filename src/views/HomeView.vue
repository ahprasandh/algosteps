<script setup>
import { computed, onMounted } from 'vue'
import { tracks } from '../data/course'
import { lessons } from '../lessons'
import { store } from '../lib/store'
import { brand } from '../config'
import UniversalScene from '../scenes/UniversalScene.vue'
import Icon from '../components/Icon.vue'

onMounted(() => { document.title = `${brand.word} ${brand.pill}` })

// Small live scenes for the two cards, drawn with the same engine as the lessons.
const art = {
  dsa: [[{ type: 'array', bars: true, barScale: 6, index: false, cells: [3, 6, 2, { v: 8, tone: 'accent' }, 5, 1, 7] }]],
  sd: [[{
    type: 'graph', id: 'g',
    nodes: [
      { id: 'u', x: -150, y: 30, label: 'user', size: 40 },
      { id: 'lb', x: -40, y: 0, label: 'LB', size: 42 },
      { id: 'a1', x: 80, y: -50, label: 'app', size: 44, tone: 'accent' },
      { id: 'a2', x: 80, y: 60, label: 'app', size: 44 },
      { id: 'db', x: 190, y: 10, label: 'DB', size: 48, h: 28 },
    ],
    edges: [
      { from: 'u', to: 'lb', flow: true, tone: 'accent' }, { from: 'lb', to: 'a1', flow: true, tone: 'accent' },
      { from: 'lb', to: 'a2' }, { from: 'a1', to: 'db', flow: true, tone: 'accent' }, { from: 'a2', to: 'db' },
    ],
    packets: [{ id: 'p', from: 'lb', to: 'a1', t: 0.5 }],
  }]],
}
const blurb = {
  dsa: 'Arrays to dynamic programming. Every structure and algorithm animated one step at a time.',
  sd: 'From one request to planet-scale systems: caching, sharding, queues, consensus and real designs.',
}

const cards = computed(() =>
  tracks.map((tr) => {
    const topics = tr.categories.flatMap((c) => c.topics)
    const done = topics.filter((t) => store.done.includes(t.slug)).length
    const next = topics.find((t) => !store.done.includes(t.slug) && lessons[t.slug]) || topics[0]
    return {
      ...tr, topics, done, next,
      steps: topics.reduce((a, t) => a + (lessons[t.slug]?.steps.length || 0), 0),
      pct: Math.round((done / topics.length) * 100),
    }
  }),
)
</script>

<template>
  <main class="home">
    <section class="hero">
      <span class="chip">Free · Interactive · Step by step</span>
      <h1>Learn how it works,<br />one step at a time.</h1>
      <p>{{ brand.tagline }} Pick a track to begin.</p>
    </section>

    <section class="tracks">
      <RouterLink v-for="c in cards" :key="c.id" :to="`/${c.next.slug}/1`" class="card track-card">
        <div class="track-art">
          <UniversalScene :state="art[c.id][0]" :all="art[c.id]" />
        </div>
        <div class="track-body">
          <div class="track-top">
            <h2>{{ c.title }}</h2>
            <span class="chip">{{ c.topics.length }} lessons</span>
          </div>
          <p>{{ blurb[c.id] }}</p>
          <ul class="track-cats">
            <li v-for="cat in c.categories.slice(0, 6)" :key="cat.key">{{ cat.title }}</li>
            <li v-if="c.categories.length > 6" class="more">+{{ c.categories.length - 6 }} more</li>
          </ul>
          <div class="track-meta">
            <span class="mono muted small">{{ c.categories.length }} chapters · {{ c.steps }} steps</span>
            <div class="bar"><div class="bar-fill" :style="{ width: c.pct + '%' }" /></div>
            <span class="mono muted small">{{ c.done }}/{{ c.topics.length }}</span>
          </div>
          <span class="btn primary track-go">
            {{ c.done ? `Continue: ${c.next.title}` : `Start with ${c.next.title}` }} <Icon name="arrowR" :size="16" />
          </span>
        </div>
      </RouterLink>
    </section>
  </main>
</template>

<style scoped>
.home { max-width: 1180px; margin: 0 auto; padding: 48px 16px 64px; }
.hero { text-align: center; display: grid; justify-items: center; gap: 14px; margin-bottom: 40px; }
.hero h1 { margin: 0; font-size: clamp(32px, 5vw, 52px); line-height: 1.05; letter-spacing: -0.04em; font-weight: 800; }
.hero p { margin: 0; max-width: 560px; color: var(--ink-3); font-size: 16.5px; }
.tracks { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 440px), 1fr)); gap: 20px; }
.track-card { display: flex; flex-direction: column; overflow: hidden; transition: transform 0.2s, box-shadow 0.2s, border-color 0.2s; }
.track-card:hover { transform: translateY(-3px); border-color: var(--line-strong); box-shadow: var(--shadow-pop); }
.track-art { height: 240px; display: flex; padding: 12px 12px 0; }
.track-art :deep(.stage) { min-height: 0; }
.track-body { display: flex; flex-direction: column; gap: 12px; padding: 18px 20px 20px; }
.track-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.track-top h2 { margin: 0; font-size: 24px; letter-spacing: -0.02em; }
.track-body p { margin: 0; color: var(--ink-2); }
.track-cats { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
.track-cats li { font-size: 12.5px; padding: 3px 9px; border-radius: 999px; background: var(--paper-2); color: var(--ink-2); }
.track-cats li.more { color: var(--ink-3); background: transparent; border: 1px dashed var(--line-strong); }
.track-meta { display: flex; align-items: center; gap: 10px; }
.track-meta .bar { flex: 1; }
.track-go { align-self: stretch; margin-top: 4px; }
</style>
