<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useTodosStore, type TodoFilter } from '@/stores/todos'

const store = useTodosStore()

const form = reactive({ title: '', description: '', dueDate: '' })
const formError = ref<string | null>(null)
const isSaving = ref(false)
const actionError = ref<string | null>(null)

const filters: { value: TodoFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
]

onMounted(() => {
  store.load()
})

async function submit() {
  formError.value = null
  if (!form.title.trim()) {
    formError.value = 'Title is required'
    return
  }
  isSaving.value = true
  try {
    await store.add({
      title: form.title.trim(),
      description: form.description.trim(),
      dueDate: form.dueDate,
    })
    form.title = ''
    form.description = ''
    form.dueDate = ''
  } catch {
    formError.value = 'Could not save the todo. Please try again.'
  } finally {
    isSaving.value = false
  }
}

async function runAction(action: () => Promise<void>, message: string) {
  actionError.value = null
  try {
    await action()
  } catch {
    actionError.value = message
  }
}
</script>

<template>
  <header class="burst">
    <h1>My Todos</h1>
    <p class="remaining" aria-live="polite">
      {{ store.remaining }} of {{ store.todos.length }} remaining
    </p>
  </header>

  <div class="panes">
    <form aria-label="New todo" novalidate @submit.prevent="submit">
      <h2>Create a new todo</h2>
      <label class="field">
        Title
        <input v-model="form.title" type="text" placeholder="What needs doing?" />
      </label>
      <label class="field">
        Description
        <textarea v-model="form.description" rows="2" placeholder="Optional details" />
      </label>
      <label class="field">
        Due date
        <input v-model="form.dueDate" type="date" />
      </label>
      <p v-if="formError" role="alert" class="notice">{{ formError }}</p>
      <button type="submit" class="button button-primary" :disabled="isSaving">
        {{ isSaving ? 'Saving...' : 'Add todo' }}
      </button>
    </form>

    <section aria-label="Todos">
      <div role="group" aria-label="Filter todos" class="filters">
        <button
          v-for="option in filters"
          :key="option.value"
          type="button"
          :aria-pressed="store.filter === option.value"
          @click="store.filter = option.value"
        >
          {{ option.label }}
        </button>
      </div>

      <p v-if="actionError" role="alert" class="notice">{{ actionError }}</p>

      <p v-if="store.isLoading" class="status">Loading todos...</p>

      <div v-else-if="store.loadError" role="alert" class="notice load-error">
        <p>{{ store.loadError }}</p>
        <button type="button" class="button" @click="store.load()">Retry</button>
      </div>

      <p v-else-if="store.visibleTodos.length === 0" class="status">
        {{
          store.todos.length === 0
            ? 'No todos yet. Create one with the form.'
            : 'Nothing to show here.'
        }}
      </p>

      <ul v-else aria-label="Todo list">
        <li v-for="todo in store.visibleTodos" :key="todo.id" :class="{ done: todo.completed }">
          <label class="check">
            <input
              type="checkbox"
              :checked="todo.completed"
              :aria-label="`Mark ${todo.title} as ${todo.completed ? 'active' : 'completed'}`"
              @change="runAction(() => store.toggle(todo.id), `Could not update ${todo.title}.`)"
            />
            <span class="title">{{ todo.title }}</span>
          </label>
          <button
            type="button"
            class="delete"
            :aria-label="`Delete ${todo.title}`"
            @click="runAction(() => store.remove(todo.id), `Could not delete ${todo.title}.`)"
          >
            Delete
          </button>
          <p v-if="todo.description" class="description">{{ todo.description }}</p>
          <p v-if="todo.dueDate" class="due">Due {{ todo.dueDate }}</p>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
header {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 0.75rem 2rem;
  padding: 3.5rem var(--gutter) 1.5rem;
}

h1 {
  color: #ffffff;
}

.remaining {
  padding: 0.3rem 0.8rem;
  border-radius: 4px;
  background: var(--panel);
  color: #ffffff;
  font: 0.875rem/1.5 var(--mono);
}

.panes {
  display: grid;
  grid-template-columns: minmax(16rem, 22rem) 1fr;
  border-bottom: 1px solid var(--stroke);
}

form {
  display: grid;
  align-content: start;
  gap: 1.1rem;
  padding: 2rem var(--gutter);
  border-right: 1px solid var(--stroke);
}

form .button {
  justify-self: start;
}

.panes section {
  min-width: 0;
}

.filters {
  display: flex;
  border-bottom: 1px solid var(--stroke);
}

.filters button {
  flex: 1;
  padding: 0.85rem 0.5rem;
  border: 0;
  border-right: 1px solid var(--stroke);
  background: none;
  box-shadow: inset 0 0 0 transparent;
  color: var(--muted);
  font: 0.875rem/1.4 var(--mono);
  cursor: pointer;
}

.filters button:last-child {
  border-right: 0;
}

.filters button[aria-pressed='true'] {
  box-shadow: inset 0 -2px 0 var(--accent);
  color: var(--ink);
}

.filters button:focus-visible {
  outline-offset: -3px;
}

ul {
  padding: 0;
  list-style: none;
}

li {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.2rem 1rem;
  padding: 1.1rem var(--gutter);
  border-bottom: 1px solid var(--stroke);
}

li:last-child {
  border-bottom: 0;
}

.check {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}

.check input {
  flex: none;
  width: 1.1rem;
  height: 1.1rem;
  accent-color: var(--accent);
}

.title {
  font-size: 1.05rem;
  font-weight: 500;
  overflow-wrap: anywhere;
}

.done .title {
  color: var(--muted);
  text-decoration: line-through;
}

.description,
.due {
  grid-column: 1;
  padding-left: 1.85rem;
  font-size: 0.925rem;
  color: var(--muted);
}

.due {
  font: 0.8rem/1.6 var(--mono);
}

.delete {
  align-self: start;
  padding: 0.15rem 0.4rem;
  border: 0;
  border-radius: 4px;
  background: none;
  color: var(--muted);
  font: 0.875rem/1.5 var(--sans);
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}

.delete:hover {
  color: var(--danger);
}

.status {
  padding: 2rem var(--gutter);
  color: var(--muted);
}

.load-error {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

@media (max-width: 48rem) {
  .panes {
    grid-template-columns: 1fr;
  }

  form {
    border-right: 0;
    border-bottom: 1px solid var(--stroke);
  }
}
</style>
