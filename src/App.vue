<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <div class="frame">
    <header>
      <RouterLink to="/" class="brand" aria-label="TWD on Vite+, home">
        twd<span aria-hidden="true">(+)</span>vp
      </RouterLink>
      <nav aria-label="Main">
        <RouterLink to="/">Home</RouterLink>
        <RouterLink to="/todos">Todos</RouterLink>
        <RouterLink to="/board">Board</RouterLink>
        <RouterLink to="/about">About</RouterLink>
      </nav>
    </header>

    <main>
      <RouterView />
    </main>

    <footer>
      <p>An example app for <a href="https://twd.dev/">TWD</a>.</p>
      <p>Not affiliated with Vite+ or Vue.</p>
    </footer>
  </div>
</template>

<style scoped>
.frame {
  display: flex;
  flex-direction: column;
  max-width: 72rem;
  min-height: 100vh;
  margin: 0 auto;
  border-inline: 1px solid var(--stroke);
}

header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 2rem;
  padding: 0.9rem var(--gutter);
  border-bottom: 1px solid var(--stroke);
}

.brand {
  font: 700 1.15rem/1.4 var(--mono);
  letter-spacing: -0.06em;
  color: var(--ink);
  text-decoration: none;
}

.brand span {
  color: var(--accent);
}

nav {
  display: flex;
  gap: 0.25rem;
}

nav a {
  padding: 0.35rem 0.7rem;
  border-radius: 6px;
  font-size: 0.925rem;
  color: var(--muted);
  text-decoration: none;
}

nav a:hover {
  color: var(--ink);
}

nav a.router-link-exact-active {
  background: var(--accent-soft);
  color: var(--accent);
}

main {
  flex: 1;
}

footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.25rem 2rem;
  padding: 1.25rem var(--gutter);
  border-top: 1px solid var(--stroke);
  font-size: 0.875rem;
  color: var(--muted);
}
</style>
