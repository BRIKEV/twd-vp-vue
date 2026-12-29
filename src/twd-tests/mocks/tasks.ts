import type { Task } from '@/api/tasks'

export const writeNotes: Task = {
  id: '1',
  title: 'Write the release notes',
  owner: 'Ana',
  priority: 'medium',
  points: 2,
  status: 'todo',
}

export const taskList: Task[] = [
  writeNotes,
  {
    id: '2',
    title: 'Update the screenshots',
    owner: 'Leo',
    priority: 'low',
    points: 1,
    status: 'todo',
  },
  {
    id: '3',
    title: 'Fix the login redirect',
    owner: 'Marta',
    priority: 'high',
    points: 5,
    status: 'in_progress',
  },
  {
    id: '4',
    title: 'Move CI to setup-vp',
    owner: 'Leo',
    priority: 'medium',
    points: 3,
    status: 'done',
  },
  {
    id: '5',
    title: 'Upgrade to Vite+ 1.2',
    owner: 'Ana',
    priority: 'high',
    points: 5,
    status: 'done',
  },
]
