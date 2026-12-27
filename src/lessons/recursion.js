import { markRaw } from 'vue'
import Scene from '../scenes/RecursionScene.vue'

const f = (n, ret) => ({ n, ret })

export default {
  scene: markRaw(Scene),
  code: [
    'fact(n):',
    '    if n = 1:',
    '        return 1               // base case',
    '    return n × fact(n − 1)     // smaller problem',
  ],
  panelTitle: () => 'Call stack',
  panel: (s) => {
    if (!s.frames.length) return [{ label: 'empty', sub: 'all calls finished', value: s.result ?? 0, hot: true }]
    return [...s.frames].reverse().map((fr, i) => ({
      label: `fact(${fr.n})`,
      sub: fr.ret != null ? 'returning' : i === 0 ? 'running' : 'waiting',
      value: fr.ret ?? '…',
      hot: i === 0,
    }))
  },
  steps: [
    {
      title: 'A function that uses itself',
      tag: 'Concept',
      body: [
        '4! means 4 × 3 × 2 × 1. Look closely: 3 × 2 × 1 is just 3!, so `fact(4) = 4 × fact(3)`.',
        'When a function is defined using a smaller version of the same problem, it is **recursive**.',
      ],
      picture: 'Nesting dolls: open one and there is a slightly smaller one inside.',
      lines: [1, 4],
      state: { frames: [f(4)], result: null },
    },
    {
      title: 'Every call gets a frame',
      tag: 'Call stack',
      body: [
        '`fact(4)` cannot finish until it knows `fact(3)`. So it pauses, and a new **frame** for fact(3) goes on top of the call stack.',
        'A frame is the call’s private notepad: its own n and where to resume.',
      ],
      lines: [4],
      state: { frames: [f(4), f(3)], result: null },
    },
    {
      title: 'The stack keeps growing',
      tag: 'Call stack',
      body: ['fact(3) waits on fact(2) in exactly the same way. Each paused frame keeps its own value of n.'],
      lines: [4],
      state: { frames: [f(4), f(3), f(2)], result: null },
    },
    {
      title: 'Hitting the base case',
      tag: 'Base case',
      body: [
        'fact(1) does not call anything. It just returns 1.',
        'Without a base case the calls would never stop, and the program would crash with a **stack overflow**.',
      ],
      lines: [2, 3],
      state: { frames: [f(4), f(3), f(2), f(1, 1)], result: null },
    },
    {
      title: 'Unwinding starts',
      tag: 'Return',
      body: ['fact(1) is popped off and hands back 1. Now fact(2) can finish: 2 × 1 = **2**.'],
      lines: [4],
      state: { frames: [f(4), f(3), f(2, 2)], result: null },
    },
    {
      title: 'Answers flow back down',
      tag: 'Return',
      body: ['fact(2) pops and returns 2. fact(3) computes 3 × 2 = **6**.'],
      lines: [4],
      state: { frames: [f(4), f(3, 6)], result: null },
    },
    {
      title: 'Back where we started',
      tag: 'Result',
      body: [
        'fact(4) receives 6 and returns 4 × 6 = **24**. The stack is empty again.',
        'The deepest the stack got was 4 frames, one per level, so this uses O(n) memory.',
      ],
      lines: [4],
      state: { frames: [], result: 24 },
    },
  ],
}
