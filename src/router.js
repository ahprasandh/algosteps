import { createRouter, createWebHashHistory } from 'vue-router'
import LessonView from './views/LessonView.vue'
import HomeView from './views/HomeView.vue'

// Hash history: GitHub Pages has no SPA fallback, so /#/topic/step is the safe choice.
export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: HomeView },
    { path: '/:topic/:step(\\d+)?', component: LessonView, props: true },
    { path: '/:rest(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})
