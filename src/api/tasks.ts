import { request } from './request'

export type TaskStatus = 'todo' | 'in_progress' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'

export interface NewTask {
  title: string
  owner: string
  priority: TaskPriority
  points: number
}

export interface Task extends NewTask {
  id: string
  status: TaskStatus
}

const BASE_URL = '/api/tasks'

export const fetchTasks = () => request<Task[]>(BASE_URL)

export const createTask = (task: NewTask) =>
  request<Task>(BASE_URL, { method: 'POST', body: JSON.stringify(task) })

export const updateTaskStatus = (id: string, status: TaskStatus) =>
  request<Task>(`${BASE_URL}/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
