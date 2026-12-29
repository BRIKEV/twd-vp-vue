import { twd, userEvent, screenDom, expect } from 'twd-js'
import { describe, it, beforeEach, afterEach } from 'twd-js/runner'
import { useTasksStore } from '@/stores/tasks'
import { taskList, writeNotes } from './mocks/tasks'

const mockTasks = () =>
  twd.mockRequest('getTasks', {
    method: 'GET',
    url: '/api/tasks',
    response: taskList,
    status: 200,
  })

describe('Release board', () => {
  beforeEach(() => {
    twd.clearRequestMockRules()
    useTasksStore().$reset()
  })

  afterEach(() => {
    twd.clearRequestMockRules()
  })

  it('should group the tasks by status and collapse a group', async () => {
    await mockTasks()
    await twd.visit('/board')

    const todo = await screenDom.findByRole('button', { name: 'To do 2 tasks, 3 points' })
    twd.should(todo, 'have.attr', 'aria-expanded', 'true')
    twd.should(await screenDom.findByText('8 of 16 points done'), 'be.visible')
    await screenDom.findByRole('rowheader', { name: 'Write the release notes' })

    await userEvent.click(todo)
    twd.should(todo, 'have.attr', 'aria-expanded', 'false')
    expect(screenDom.queryByRole('rowheader', { name: 'Write the release notes' })).to.equal(null)
    await screenDom.findByRole('rowheader', { name: 'Fix the login redirect' })

    await userEvent.click(todo)
    await screenDom.findByRole('rowheader', { name: 'Write the release notes' })
  })

  it('should move a task to another group when its status changes', async () => {
    await mockTasks()
    await twd.mockRequest('moveTask', {
      method: 'PATCH',
      url: '/api/tasks/1',
      response: { ...writeNotes, status: 'done' },
      status: 200,
    })
    await twd.visit('/board')

    const status = await screenDom.findByLabelText('Status of Write the release notes')
    await userEvent.selectOptions(status, 'Done')

    const rule = await twd.waitForRequest('moveTask')
    expect(rule.request).to.deep.equal({ status: 'done' })
    await screenDom.findByText('Moved Write the release notes to Done')
    await screenDom.findByRole('button', { name: 'To do 1 task, 1 point' })
    await screenDom.findByRole('button', { name: 'Done 3 tasks, 10 points' })
    twd.should(await screenDom.findByText('10 of 16 points done'), 'be.visible')
  })

  it('should put the task back when the move fails, and move it on the second try', async () => {
    await mockTasks()
    await twd.mockRequest('moveTask', {
      method: 'PATCH',
      url: '/api/tasks/1',
      response: { message: 'Internal Server Error' },
      status: 500,
      delay: 1500, // longer than the pause after each step in a recording
    })
    await twd.visit('/board')

    const status = await screenDom.findByLabelText('Status of Write the release notes')
    await userEvent.selectOptions(status, 'In progress')

    // The board does not wait for the API: the task moves at once
    await screenDom.findByRole('button', { name: 'In progress 2 tasks, 7 points' })

    const alert = await screenDom.findByRole('alert')
    twd.should(
      alert,
      'contain.text',
      'Could not move Write the release notes. It is back in To do.',
    )
    await screenDom.findByRole('button', { name: 'To do 2 tasks, 3 points' })
    const restored = await screenDom.findByLabelText('Status of Write the release notes')
    twd.should(restored, 'have.value', 'todo')
    // Only user events are paced in a recording: this keeps the message on screen
    await userEvent.hover(alert)

    await twd.mockRequest('moveTask', {
      method: 'PATCH',
      url: '/api/tasks/1',
      response: { ...writeNotes, status: 'in_progress' },
      status: 200,
    })
    const tryAgain = await screenDom.findByRole('button', { name: 'Try again' })
    await userEvent.hover(tryAgain)
    await userEvent.click(tryAgain)
    await screenDom.findByText('Moved Write the release notes to In progress')
    expect(screenDom.queryByRole('alert')).to.equal(null)
  })

  it('should check the new task form before adding the task to the board', async () => {
    await mockTasks()
    await twd.mockRequest('createTask', {
      method: 'POST',
      url: '/api/tasks',
      response: {
        id: '6',
        title: 'Record the demo',
        owner: 'Marta',
        priority: 'high',
        points: 8,
        status: 'todo',
      },
      status: 201,
    })
    await twd.visit('/board')

    await userEvent.click(await screenDom.findByRole('button', { name: 'Add task' }))
    await userEvent.type(await screenDom.findByLabelText('Task'), 'Record the demo')
    const points = await screenDom.findByLabelText('Points')
    await userEvent.type(points, '40')
    const save = await screenDom.findByRole('button', { name: 'Save task' })
    await userEvent.click(save)

    await screenDom.findByText('Use a whole number, 1 to 13')
    const owner = await screenDom.findByLabelText('Owner')
    twd.should(owner, 'have.attr', 'aria-invalid', 'true')
    twd.should(owner, 'be.focused')
    expect(twd.getRequestCount('createTask')).to.equal(0)

    await userEvent.type(owner, 'Marta')
    await userEvent.selectOptions(await screenDom.findByLabelText('Priority'), 'High')
    await userEvent.clear(points)
    await userEvent.type(points, '8')
    await userEvent.click(save)

    const rule = await twd.waitForRequest('createTask')
    expect(rule.request).to.deep.equal({
      title: 'Record the demo',
      owner: 'Marta',
      priority: 'high',
      points: 8,
    })
    await screenDom.findByRole('rowheader', { name: 'Record the demo' })
    await screenDom.findByRole('button', { name: 'To do 3 tasks, 11 points' })
  })

  it('should show an empty board after a failed load is retried', async () => {
    await twd.mockRequest('getTasks', {
      method: 'GET',
      url: '/api/tasks',
      response: { message: 'Internal Server Error' },
      status: 500,
    })
    await twd.visit('/board')

    twd.should(await screenDom.findByText('Could not load the board.'), 'be.visible')
    twd.should(await screenDom.findByRole('button', { name: 'Add task' }), 'be.disabled')

    await twd.mockRequest('getTasks', {
      method: 'GET',
      url: '/api/tasks',
      response: [],
      status: 200,
    })
    const retry = await screenDom.findByRole('button', { name: 'Retry' })
    await userEvent.hover(retry)
    await userEvent.click(retry)
    twd.should(
      await screenDom.findByText('The board is empty. Add the first task to start.'),
      'be.visible',
    )
  })
})
