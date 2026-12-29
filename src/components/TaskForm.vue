<script setup lang="ts">
import { nextTick, onMounted, reactive, ref, useTemplateRef } from 'vue'
import { useTasksStore } from '@/stores/tasks'
import type { Task, TaskPriority } from '@/api/tasks'

const emit = defineEmits<{ added: [task: Task]; cancel: [] }>()
const store = useTasksStore()

const form = reactive({
  title: '',
  owner: '',
  priority: 'medium' as TaskPriority,
  points: '' as number | '',
})
const errors = reactive({ title: '', owner: '', points: '' })
const saveError = ref('')
const isSaving = ref(false)
const formEl = useTemplateRef('formEl')

onMounted(() => formEl.value?.querySelector('input')?.focus())

function validate() {
  const points = Number(form.points)
  errors.title = form.title.trim() ? '' : 'Give the task a name'
  errors.owner = form.owner.trim() ? '' : 'Say who owns it'
  errors.points =
    Number.isInteger(points) && points >= 1 && points <= 13 ? '' : 'Use a whole number, 1 to 13'
  return !errors.title && !errors.owner && !errors.points
}

async function submit() {
  saveError.value = ''
  if (!validate()) {
    await nextTick()
    formEl.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    return
  }
  isSaving.value = true
  try {
    const task = await store.add({
      title: form.title.trim(),
      owner: form.owner.trim(),
      priority: form.priority,
      points: Number(form.points),
    })
    emit('added', task)
  } catch {
    saveError.value = 'Could not add the task. Please try again.'
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <form ref="formEl" aria-label="New task" novalidate @submit.prevent="submit">
    <div class="fields">
      <div class="field">
        <label for="task-title">Task</label>
        <input
          id="task-title"
          v-model="form.title"
          type="text"
          :aria-invalid="!!errors.title"
          aria-describedby="task-title-error"
          @input="errors.title = ''"
        />
        <p id="task-title-error" class="error">{{ errors.title }}</p>
      </div>
      <div class="field">
        <label for="task-owner">Owner</label>
        <input
          id="task-owner"
          v-model="form.owner"
          type="text"
          :aria-invalid="!!errors.owner"
          aria-describedby="task-owner-error"
          @input="errors.owner = ''"
        />
        <p id="task-owner-error" class="error">{{ errors.owner }}</p>
      </div>
      <div class="field">
        <label for="task-priority">Priority</label>
        <select id="task-priority" v-model="form.priority">
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </div>
      <div class="field">
        <label for="task-points">Points</label>
        <input
          id="task-points"
          v-model.number="form.points"
          type="number"
          min="1"
          max="13"
          :aria-invalid="!!errors.points"
          aria-describedby="task-points-error"
          @input="errors.points = ''"
        />
        <p id="task-points-error" class="error">{{ errors.points }}</p>
      </div>
    </div>
    <p v-if="saveError" role="alert" class="notice">{{ saveError }}</p>
    <div class="actions">
      <button type="submit" class="button button-primary" :disabled="isSaving">
        {{ isSaving ? 'Saving...' : 'Save task' }}
      </button>
      <button type="button" class="button" @click="emit('cancel')">Cancel</button>
    </div>
  </form>
</template>

<style scoped>
form {
  display: grid;
  gap: 1rem;
  padding: 1.5rem var(--gutter);
  border-bottom: 1px solid var(--stroke);
  background: var(--paper-soft);
}

.fields {
  display: grid;
  grid-template-columns: 2.2fr 1.2fr 1fr 1.2fr;
  align-items: start;
  gap: 1rem;
}

.field input[aria-invalid='true'] {
  border-color: var(--danger);
  box-shadow: 0 0 0 1px var(--danger);
}

.error {
  min-height: 1.4em;
  font-weight: 400;
  color: var(--danger);
}

.actions {
  display: flex;
  gap: 0.6rem;
}

@media (max-width: 48rem) {
  .fields {
    grid-template-columns: 1fr;
    gap: 0.5rem;
  }
}
</style>
