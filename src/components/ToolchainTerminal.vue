<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'

type Tone = 'pass' | 'dim'

const commands: {
  id: string
  command: string
  about: string
  output: { text: string; tone?: Tone }[]
}[] = [
  {
    id: 'dev',
    command: 'vp dev',
    about: 'The twd() plugin adds the sidebar and finds the tests.',
    output: [
      { text: '➜  Local:   http://localhost:5173/' },
      { text: '➜  the TWD sidebar opens next to the app', tone: 'dim' },
    ],
  },
  {
    id: 'check',
    command: 'vp check',
    about: 'Oxlint loads twd-lint, so a missing await in a test fails here.',
    output: [
      { text: 'pass: All files are correctly formatted', tone: 'pass' },
      { text: 'pass: Found no warnings, lint errors, or type errors', tone: 'pass' },
    ],
  },
  {
    id: 'test',
    command: 'vp run test:ci',
    about: 'twd-cli runs the same tests in headless Chrome.',
    output: [
      { text: '✓ Todos page > Loading the list', tone: 'pass' },
      { text: '✓ Todos page > Creating a todo', tone: 'pass' },
      { text: 'then every mock is checked against the OpenAPI contract', tone: 'dim' },
    ],
  },
  {
    id: 'build',
    command: 'vp build',
    about: 'The twd() plugin only runs in the dev server.',
    output: [
      { text: '✓ built', tone: 'pass' },
      { text: 'dist/ has the app and none of the tests', tone: 'dim' },
    ],
  },
]

const selected = ref(0)
const current = computed(() => commands[selected.value]!)
const tabs = useTemplateRef<HTMLButtonElement[]>('tabs')

function move(step: number) {
  selected.value = (selected.value + step + commands.length) % commands.length
  tabs.value?.[selected.value]?.focus()
}
</script>

<template>
  <div class="terminal">
    <div role="tabpanel" id="terminal-panel" :aria-labelledby="`tab-${current.id}`" tabindex="0">
      <p class="command"><span aria-hidden="true">$ </span>{{ current.command }}</p>
      <p v-for="line in current.output" :key="line.text" :class="line.tone">{{ line.text }}</p>
      <p class="about">{{ current.about }}</p>
    </div>
    <div
      role="tablist"
      aria-label="Vite+ commands"
      @keydown.right.prevent="move(1)"
      @keydown.left.prevent="move(-1)"
    >
      <button
        v-for="(item, index) in commands"
        :id="`tab-${item.id}`"
        :key="item.id"
        ref="tabs"
        type="button"
        role="tab"
        aria-controls="terminal-panel"
        :aria-selected="index === selected"
        :tabindex="index === selected ? 0 : -1"
        @click="selected = index"
      >
        {{ item.id }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.terminal {
  display: flex;
  flex-direction: column;
  max-width: 44rem;
  margin: 0 auto;
  border-radius: 8px 8px 0 0;
  background: var(--panel);
  box-shadow: 0 0 0 4px #6b77f866;
  color: #ffffff;
  font: 0.875rem/1.9 var(--mono);
}

[role='tabpanel'] {
  min-height: 13rem;
  padding: 1.5rem;
  overflow-wrap: anywhere;
}

[role='tabpanel']:focus-visible {
  outline-color: #b39aff;
}

.command {
  margin-bottom: 0.5rem;
  font-weight: 700;
}

.pass {
  color: #22ff73;
}

.dim {
  color: #a9a2b1;
}

.about {
  margin-top: 0.75rem;
  color: #b39aff;
}

[role='tablist'] {
  display: flex;
  align-self: center;
  margin-bottom: 1.25rem;
  padding: 3px;
  border: 1px solid #3b3440;
  border-radius: 6px;
}

[role='tab'] {
  padding: 0.1rem 0.8rem;
  border: 0;
  border-radius: 4px;
  background: none;
  color: #a9a2b1;
  font: inherit;
  cursor: pointer;
}

[role='tab']:focus-visible {
  outline-color: #b39aff;
}

[role='tab'][aria-selected='true'] {
  background: #ffffff;
  color: #16171d;
}
</style>
