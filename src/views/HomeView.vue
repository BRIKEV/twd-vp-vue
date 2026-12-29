<script setup lang="ts">
import { RouterLink } from 'vue-router'
import ToolchainTerminal from '@/components/ToolchainTerminal.vue'
</script>

<template>
  <section class="hero">
    <p class="eyebrow">Vue 3 on Vite+</p>
    <h1>One tool for the app, one tab for its tests</h1>
    <p class="lead">
      Vite+ puts the dev server, the linter and the build behind <code>vp</code>. TWD adds browser
      tests to each of them.
    </p>
    <RouterLink to="/todos" class="button button-primary">Open the todos demo</RouterLink>
  </section>

  <div class="burst stage">
    <ToolchainTerminal />
  </div>

  <div class="cells">
    <section>
      <h2>One config file</h2>
      <p>
        The sidebar, the test lint rules and the coverage all live in <code>vite.config.ts</code>.
      </p>
    </section>
    <section>
      <h2>No backend</h2>
      <p>TWD mocks every request, so the tests run with nothing but the dev server.</p>
    </section>
    <section>
      <h2>Honest mocks</h2>
      <p>Each mock is checked against the OpenAPI spec in <code>contracts/</code>.</p>
    </section>
  </div>
</template>

<style scoped>
.hero {
  display: grid;
  justify-items: center;
  gap: 1.1rem;
  padding: clamp(2.5rem, 7vw, 4.5rem) var(--gutter);
  text-align: center;
}

.hero .eyebrow {
  color: var(--accent);
}

h1 {
  max-width: 16ch;
}

.lead {
  max-width: 34rem;
  font-size: 1.1rem;
  color: var(--muted);
}

.hero .button {
  text-decoration: none;
}

.stage {
  padding: clamp(2rem, 6vw, 4rem) clamp(1rem, 6vw, 4rem) 0;
}

.cells {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: 1px;
  border-bottom: 1px solid var(--stroke);
  background: var(--stroke);
}

.cells section {
  display: grid;
  align-content: start;
  gap: 0.6rem;
  padding: 2rem var(--gutter);
  background: var(--paper);
}

.cells h2 {
  font-size: 1.25rem;
}

.cells p {
  color: var(--muted);
}
</style>
