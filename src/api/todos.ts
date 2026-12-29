import { request } from './request'

export interface Todo {
  id: string
  title: string
  description: string
  dueDate: string
  completed: boolean
}

export interface NewTodo {
  title: string
  description: string
  dueDate: string
}

const BASE_URL = '/api/todos'

export const fetchTodos = () => request<Todo[]>(BASE_URL)

export const createTodo = (todo: NewTodo) =>
  request<Todo>(BASE_URL, { method: 'POST', body: JSON.stringify(todo) })

export const updateTodo = (id: string, changes: Partial<Omit<Todo, 'id'>>) =>
  request<Todo>(`${BASE_URL}/${id}`, { method: 'PATCH', body: JSON.stringify(changes) })

export const deleteTodo = (id: string) => request<void>(`${BASE_URL}/${id}`, { method: 'DELETE' })
