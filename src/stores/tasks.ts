import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import * as api from '@/api/tasks'
import type { NewTask, Task, TaskStatus } from '@/api/tasks'

export const statuses: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
]

export const statusLabel = (status: TaskStatus) =>
  statuses.find((item) => item.value === status)!.label

const sumPoints = (tasks: Task[]) => tasks.reduce((total, task) => total + task.points, 0)

export const useTasksStore = defineStore('tasks', () => {
  const tasks = ref<Task[]>([])
  const isLoading = ref(false)
  const loadError = ref<string | null>(null)
  const savingIds = ref<string[]>([])

  const groups = computed(() =>
    statuses.map((status) => {
      const items = tasks.value.filter((task) => task.status === status.value)
      return { ...status, tasks: items, points: sumPoints(items) }
    }),
  )
  const totalPoints = computed(() => sumPoints(tasks.value))
  const donePoints = computed(() => sumPoints(tasks.value.filter((task) => task.status === 'done')))

  async function load() {
    isLoading.value = true
    loadError.value = null
    try {
      tasks.value = await api.fetchTasks()
    } catch {
      loadError.value = 'Could not load the board.'
    } finally {
      isLoading.value = false
    }
  }

  async function add(task: NewTask) {
    const created = await api.createTask(task)
    tasks.value.push(created)
    return created
  }

  // Moves the task at once, and puts it back if the API refuses the change.
  async function move(task: Task, status: TaskStatus) {
    const previous = task.status
    task.status = status
    savingIds.value.push(task.id)
    try {
      Object.assign(task, await api.updateTaskStatus(task.id, status))
    } catch (error) {
      task.status = previous
      throw error
    } finally {
      savingIds.value = savingIds.value.filter((id) => id !== task.id)
    }
  }

  function $reset() {
    tasks.value = []
    isLoading.value = false
    loadError.value = null
    savingIds.value = []
  }

  return {
    tasks,
    isLoading,
    loadError,
    savingIds,
    groups,
    totalPoints,
    donePoints,
    load,
    add,
    move,
    $reset,
  }
})
