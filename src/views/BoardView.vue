<script setup lang="ts">
import { nextTick, onMounted, reactive, ref, useTemplateRef } from 'vue'
import TaskForm from '@/components/TaskForm.vue'
import { statusLabel, statuses, useTasksStore } from '@/stores/tasks'
import type { Task, TaskStatus } from '@/api/tasks'

const store = useTasksStore()

const closed = reactive(new Set<TaskStatus>())
const isAdding = ref(false)
const message = ref('')
const failed = ref<{ task: Task; status: TaskStatus } | null>(null)
const changedId = ref<string | null>(null)
const addButton = useTemplateRef('addButton')

onMounted(() => {
  store.load()
})

function toggle(status: TaskStatus) {
  if (!closed.delete(status)) closed.add(status)
}

async function move(task: Task, status: TaskStatus) {
  failed.value = null
  message.value = ''
  changedId.value = task.id
  try {
    await store.move(task, status)
    message.value = `Moved ${task.title} to ${statusLabel(status)}`
  } catch {
    failed.value = { task, status }
  }
  // The row now lives in another group, so its select is a new element
  await nextTick()
  const target =
    document.getElementById(`status-${task.id}`) ?? document.getElementById(`group-${task.status}`)
  target?.focus()
}

async function closeForm() {
  isAdding.value = false
  await nextTick()
  addButton.value?.focus()
}

async function onAdded(task: Task) {
  closed.delete(task.status)
  changedId.value = task.id
  failed.value = null
  message.value = `Added ${task.title} to ${statusLabel(task.status)}`
  await closeForm()
}
</script>

<template>
  <header class="burst">
    <h1>Release board</h1>
    <div class="progress">
      <p id="progress-label">{{ store.donePoints }} of {{ store.totalPoints }} points done</p>
      <progress
        aria-labelledby="progress-label"
        :value="store.donePoints"
        :max="store.totalPoints || 1"
      />
    </div>
  </header>

  <div class="toolbar">
    <p role="status">{{ message }}</p>
    <button
      v-if="!isAdding"
      ref="addButton"
      type="button"
      class="button button-primary"
      :disabled="store.isLoading || !!store.loadError"
      @click="isAdding = true"
    >
      Add task
    </button>
  </div>

  <TaskForm v-if="isAdding" @added="onAdded" @cancel="closeForm" />

  <div v-if="failed" role="alert" class="notice">
    <p>
      Could not move {{ failed.task.title }}. It is back in {{ statusLabel(failed.task.status) }}.
    </p>
    <button type="button" class="button" @click="move(failed.task, failed.status)">
      Try again
    </button>
  </div>

  <p v-if="store.isLoading" class="empty">Loading the board...</p>

  <div v-else-if="store.loadError" role="alert" class="notice">
    <p>{{ store.loadError }}</p>
    <button type="button" class="button" @click="store.load()">Retry</button>
  </div>

  <p v-else-if="store.tasks.length === 0" class="empty">
    The board is empty. Add the first task to start.
  </p>

  <table v-else>
    <caption class="visually-hidden">
      Tasks grouped by status
    </caption>
    <thead>
      <tr>
        <th scope="col">Task</th>
        <th scope="col">Owner</th>
        <th scope="col">Priority</th>
        <th scope="col" class="number">Points</th>
        <th scope="col">Status</th>
      </tr>
    </thead>
    <tbody v-for="group in store.groups" :key="group.value" :class="group.value">
      <tr class="group">
        <th scope="rowgroup" colspan="5">
          <button
            :id="`group-${group.value}`"
            type="button"
            :aria-expanded="!closed.has(group.value)"
            @click="toggle(group.value)"
          >
            <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4 2l4 4-4 4" /></svg>
            <span class="name">{{ group.label }}</span>
            <span class="count">
              {{ group.tasks.length }} {{ group.tasks.length === 1 ? 'task' : 'tasks' }},
              {{ group.points }} {{ group.points === 1 ? 'point' : 'points' }}
            </span>
          </button>
        </th>
      </tr>
      <template v-if="!closed.has(group.value)">
        <tr
          v-for="task in group.tasks"
          :key="task.id"
          :class="{ changed: task.id === changedId }"
          :aria-busy="store.savingIds.includes(task.id)"
        >
          <th scope="row">{{ task.title }}</th>
          <td>{{ task.owner }}</td>
          <td>
            <span class="priority" :class="task.priority">{{ task.priority }}</span>
          </td>
          <td class="number">{{ task.points }}</td>
          <td>
            <select
              :id="`status-${task.id}`"
              :value="task.status"
              :aria-label="`Status of ${task.title}`"
              :disabled="store.savingIds.includes(task.id)"
              @change="move(task, ($event.target as HTMLSelectElement).value as TaskStatus)"
            >
              <option v-for="status in statuses" :key="status.value" :value="status.value">
                {{ status.label }}
              </option>
            </select>
          </td>
        </tr>
        <tr v-if="group.tasks.length === 0" class="none">
          <td colspan="5">Nothing here</td>
        </tr>
      </template>
    </tbody>
  </table>
</template>

<style scoped>
header {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 1rem 2rem;
  padding: 3.5rem var(--gutter) 1.5rem;
}

h1 {
  color: #ffffff;
}

.progress {
  display: grid;
  gap: 0.5rem;
  width: 16rem;
  padding: 0.7rem 0.9rem 0.8rem;
  border-radius: 6px;
  background: var(--panel);
  color: #ffffff;
  font: 0.875rem/1.4 var(--mono);
}

progress {
  width: 100%;
  height: 6px;
  overflow: hidden;
  border: 0;
  border-radius: 3px;
  background: #3b3440;
  appearance: none;
}

progress::-webkit-progress-bar {
  background: #3b3440;
}

progress::-webkit-progress-value {
  background: #22ff73;
  transition: inline-size 0.4s ease-out;
}

progress::-moz-progress-bar {
  background: #22ff73;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-height: 4.4rem;
  padding: 0.9rem var(--gutter);
  border-bottom: 1px solid var(--stroke);
}

.toolbar p {
  color: var(--muted);
}

.notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  padding: 0.7rem var(--gutter);
}

.empty {
  padding: 3rem var(--gutter);
  color: var(--muted);
}

table {
  width: 100%;
  border-collapse: collapse;
  border-bottom: 1px solid var(--stroke);
}

th,
td {
  padding: 0.6rem 0.75rem;
  text-align: left;
  font-weight: 400;
}

th:first-child,
td:first-child {
  padding-left: var(--gutter);
}

th:last-child,
td:last-child {
  padding-right: var(--gutter);
}

thead th {
  font: 0.75rem/1.4 var(--mono);
  text-transform: uppercase;
  color: var(--muted);
}

.number {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

td.number,
th.number {
  padding-right: 2.5rem;
}

tbody tr {
  border-top: 1px solid var(--stroke);
}

tbody th[scope='row'] {
  padding-left: calc(var(--gutter) + 1.6rem);
  font-weight: 500;
}

.group th {
  padding: 0;
  background: var(--paper-soft);
}

.group button {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.7rem var(--gutter);
  border: 0;
  background: none;
  color: var(--ink);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.group button:focus-visible {
  outline-offset: -3px;
}

.group svg {
  width: 0.85rem;
  fill: none;
  stroke: var(--muted);
  stroke-width: 1.8;
  transition: rotate 0.2s ease-out;
}

[aria-expanded='true'] svg {
  rotate: 90deg;
}

.name {
  padding: 0.1rem 0.6rem;
  border-radius: 4px;
  background: var(--stroke);
  font: 0.85rem/1.5 var(--mono);
}

.in_progress .name {
  background: var(--accent);
  color: var(--paper);
}

.done .name {
  background: #0c6b32;
  color: #ffffff;
}

.count {
  font-size: 0.875rem;
  color: var(--muted);
}

.priority {
  text-transform: capitalize;
  color: var(--muted);
}

.priority.high {
  font-weight: 600;
  color: var(--ink);
}

td select {
  width: 100%;
  max-width: 11rem;
  padding: 0.4rem 0.5rem;
  border: 1px solid var(--field-stroke);
  border-radius: 6px;
  background: var(--paper);
  color: var(--ink);
  font: 0.925rem/1.4 var(--sans);
}

[aria-busy='true'] {
  opacity: 0.6;
}

.none td {
  padding-left: calc(var(--gutter) + 1.6rem);
  color: var(--muted);
}

.changed {
  animation: changed 1.8s ease-out;
}

@keyframes changed {
  from {
    background: var(--accent-soft);
    box-shadow: inset 4px 0 0 var(--accent);
  }
}

@media (prefers-reduced-motion: reduce) {
  .changed {
    animation: none;
  }

  .group svg,
  progress::-webkit-progress-value {
    transition: none;
  }
}

@media (max-width: 48rem) {
  thead {
    display: none;
  }

  tbody tr:not(.group, .none) {
    display: grid;
    grid-template-columns: auto auto 1fr;
    align-items: center;
    padding: 0.8rem var(--gutter);
    gap: 0.4rem 1rem;
  }

  tbody tr:not(.group) > *,
  tbody th[scope='row'] {
    padding: 0;
  }

  tbody th[scope='row'],
  tr:not(.none) td:last-child {
    grid-column: 1 / -1;
  }

  .none td {
    display: block;
    padding: 0.8rem var(--gutter);
  }

  td.number {
    text-align: left;
  }

  td.number::after {
    content: ' pts';
  }

  td select {
    max-width: none;
    font-size: 1rem;
  }
}
</style>
