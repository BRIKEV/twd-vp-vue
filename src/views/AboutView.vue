<template>
  <section class="about">
    <p class="eyebrow">About</p>
    <h1>What this example shows</h1>
    <p>
      A small Vue 3 app with Pinia and Vue Router, built with
      <a href="https://viteplus.dev/">Vite+</a> and tested with
      <a href="https://twd.dev/">TWD (Test While Developing)</a>.
    </p>
    <p>
      The tests are in <code>src/twd-tests/</code>. They run in the sidebar while you code, and in
      headless Chrome on every pull request.
    </p>
  </section>
</template>

<style scoped>
.about {
  display: grid;
  gap: 1.1rem;
  max-width: 44rem;
  padding: clamp(2.5rem, 7vw, 4.5rem) var(--gutter);
}

.about p:not(.eyebrow) {
  font-size: 1.1rem;
  color: var(--muted);
}
</style>
