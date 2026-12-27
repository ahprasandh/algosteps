<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import Icon from './Icon.vue'
import { store } from '../lib/store'
import { allTopics, tracks } from '../data/course'
import { lessons } from '../lessons'
import { brand } from '../config'

const router = useRouter()
const q = ref('')
const open = ref(false)
const active = ref(0)
const input = ref(null)

const results = computed(() => {
  const s = q.value.trim().toLowerCase()
  if (!s) return []
  return allTopics
    .filter((t) => t.title.toLowerCase().includes(s) || t.category.title.toLowerCase().includes(s))
    .slice(0, 8)
})

const pick = (t) => {
  if (!t) return
  router.push(`/${t.slug}/1`)
  q.value = ''
  open.value = false
  input.value?.blur()
}
const onKey = (e) => {
  if (e.key === 'ArrowDown') { active.value = Math.min(active.value + 1, results.value.length - 1); e.preventDefault() }
  else if (e.key === 'ArrowUp') { active.value = Math.max(active.value - 1, 0); e.preventDefault() }
  else if (e.key === 'Enter') pick(results.value[active.value])
  else if (e.key === 'Escape') { open.value = false; input.value?.blur() }
}
const slash = (e) => {
  if (e.key === '/' && !/input|textarea/i.test(document.activeElement?.tagName)) { e.preventDefault(); input.value?.focus() }
}
onMounted(() => window.addEventListener('keydown', slash))
onBeforeUnmount(() => window.removeEventListener('keydown', slash))

const route = useRoute()
const activeTrack = computed(() => allTopics.find((t) => t.slug === route.params.topic)?.category.track.id ?? null)
</script>

<template>
  <header class="topbar">
    <button class="icon-btn" aria-label="Open course menu" @click="store.drawer = true"><Icon name="menu" /></button>
    <RouterLink to="/" class="brand" aria-label="Home">
      <span class="brand-tile"><Icon name="layers" :size="17" /></span>
      <span class="brand-word">{{ brand.word }}</span>
      <span class="brand-pill">{{ brand.pill }}</span>
    </RouterLink>
    <nav class="nav">
      <RouterLink v-for="tr in tracks" :key="tr.id" :to="`/${tr.categories[0].topics[0].slug}/1`" class="nav-track"
        :class="{ on: tr.id === activeTrack }">
        <Icon :name="tr.id === 'dsa' ? 'book' : 'layers'" :size="17" /> {{ tr.title }}
      </RouterLink>
    </nav>
    <div class="spacer" />
    <div class="search" :class="{ open: open && results.length }">
      <Icon name="search" :size="16" />
      <input ref="input" v-model="q" type="search" placeholder="Search topics, algorithms…" aria-label="Search topics"
        @focus="open = true" @blur="open = false" @input="active = 0; open = true" @keydown="onKey" />
      <kbd>/</kbd>
      <ul v-if="open && results.length" class="search-results" role="listbox">
        <li v-for="(t, i) in results" :key="t.slug" :class="{ on: i === active }" role="option" @mousedown.prevent="pick(t)">
          <span class="sr-title">{{ t.title }}</span>
          <span class="sr-cat">{{ t.category.track.short }} · {{ t.category.num }} · {{ t.category.title }}</span>
          <span v-if="!lessons[t.slug]" class="sr-soon">soon</span>
        </li>
      </ul>
    </div>
    <button class="icon-btn" :aria-label="store.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
      @click="store.theme = store.theme === 'dark' ? 'light' : 'dark'">
      <Icon :name="store.theme === 'dark' ? 'sun' : 'moon'" />
    </button>
  </header>
</template>
