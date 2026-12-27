<script setup>
import Icon from './Icon.vue'

defineProps({ lines: Array, hot: Array })

const KW = /\b(if|return|for|in|while|null|and|or|not|else)\b/g
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const paint = (line) => {
  const i = line.indexOf('//')
  const code = i >= 0 ? line.slice(0, i) : line
  const cm = i >= 0 ? line.slice(i) : ''
  let out = esc(code)
    .replace(KW, '<span class="kw">$1</span>')
    .replace(/\b([a-z_]+)(?=\()/g, '<span class="fn">$1</span>')
    .replace(/\b(\d+)\b/g, '<span class="num">$1</span>')
  if (cm) out += `<span class="cm">${esc(cm)}</span>`
  return out || '&nbsp;'
}
</script>

<template>
  <section class="card code-card">
    <h3 class="card-title"><Icon name="list" :size="17" class="accent-ic" /> Pseudocode</h3>
    <pre class="code"><div v-for="(l, i) in lines" :key="i" class="cl" :class="{ hot: hot.includes(i + 1) }"><span class="ln">{{ i + 1 }}</span><span class="lc" v-html="paint(l)" /></div></pre>
  </section>
</template>
