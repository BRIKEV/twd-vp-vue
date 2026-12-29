import { twd, userEvent, screenDom, expect } from 'twd-js'
import { describe, it, beforeEach } from 'twd-js/runner'
import { todoList } from './mocks/todos'
import { useTodosStore } from '@/stores/todos'

describe('Home page', () => {
  beforeEach(() => {
    twd.clearRequestMockRules()
    useTodosStore().$reset()
  })

  it('should show what each vp command does with TWD', async () => {
    await twd.visit('/')

    const dev = await screenDom.findByRole('tab', { name: 'dev' })
    twd.should(dev, 'have.attr', 'aria-selected', 'true')

    const check = await screenDom.findByRole('tab', { name: 'check' })
    await userEvent.click(check)
    const checkPanel = await screenDom.findByRole('tabpanel', { name: 'check' })
    twd.should(checkPanel, 'contain.text', 'vp check')

    // The tabs also work from the keyboard
    await userEvent.keyboard('{ArrowRight}')
    const testPanel = await screenDom.findByRole('tabpanel', { name: 'test' })
    twd.should(testPanel, 'contain.text', 'vp run test:ci')
    twd.should(await screenDom.findByRole('tab', { name: 'test' }), 'be.focused')
    expect(screenDom.queryByRole('tabpanel', { name: 'check' })).to.equal(null)
  })

  it('should open the todos demo', async () => {
    await twd.mockRequest('getTodos', {
      method: 'GET',
      url: '/api/todos',
      response: todoList,
      status: 200,
    })
    await twd.visit('/')

    const link = await screenDom.findByRole('link', { name: 'Open the todos demo' })
    await userEvent.click(link)
    await twd.waitForRequest('getTodos')

    const heading = await screenDom.findByRole('heading', { name: 'My Todos' })
    twd.should(heading, 'be.visible')
    await twd.url().should('contain.url', '/todos')
  })
})
