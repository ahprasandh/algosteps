<script setup>
defineProps({ title: String, rows: Array })
</script>

<template>
  <section class="card state-card">
    <h3 class="card-title">{{ title }}</h3>
    <TransitionGroup tag="ul" name="row" class="rows">
      <li v-for="r in rows" :key="r.label" class="row" :class="{ hot: r.hot }">
        <span class="row-label mono">{{ r.label }}</span>
        <span class="row-sub">{{ r.sub }}</span>
        <span class="row-val mono">{{ r.value }}</span>
      </li>
    </TransitionGroup>
  </section>
</template>
