import { reactive, watch } from 'vue'

const read = (k, fallback) => {
  try {
    const v = localStorage.getItem(k)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}
const write = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {}
}

const prefersDark = typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches

export const store = reactive({
  theme: read('as.theme', prefersDark ? 'dark' : 'light'),
  done: read('as.done', []),
  drawer: false,
})

watch(
  () => store.theme,
  (t) => {
    document.documentElement.dataset.theme = t
    write('as.theme', t)
  },
  { immediate: true },
)
watch(() => store.done, (d) => write('as.done', d), { deep: true })

export const markDone = (slug) => {
  if (!store.done.includes(slug)) store.done.push(slug)
}
