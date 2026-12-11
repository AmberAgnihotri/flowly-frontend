
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { logIn, openProject, testProject, testTask } from './test-helpers'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Flowly tasks', () => {
  it('loads and displays tasks in the project', async () => {
    const user = userEvent.setup()

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    expect(
      await screen.findByRole('button', {
        name: 'View details for Prepare presentation',
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByText('Prepare the school presentation.'),
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      '/api/project-boards/1/tasks',
      { credentials: 'include' },
    )
  })

  it('creates a new task', async () => {
    const user = userEvent.setup()
    const newTask = {
      ...testTask,
      id: 2,
      title: 'Write project report',
      description: 'Write the final report.',
    }

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [newTask],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    await user.click(
      screen.getByRole('button', { name: '+ New task' }),
    )

    await user.type(
      screen.getByLabelText('Task title'),
      'Write project report',
    )
    await user.type(
      screen.getByLabelText('Description'),
      'Write the final report.',
    )

    await user.click(screen.getByRole('button', { name: 'Save task' }))

    expect(
      await screen.findByRole('button', {
        name: 'View details for Write project report',
      }),
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      '/api/project-boards/1/tasks',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Write project report',
          description: 'Write the final report.',
          status: 'BACKLOG',
        }),
      }),
    )
  })

  it('edits an existing task', async () => {
    const user = userEvent.setup()
    const updatedTask = {
      ...testTask,
      title: 'Updated presentation',
      description: 'The updated presentation description.',
    }

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [updatedTask],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    const taskCard = await screen.findByRole('button', {
      name: 'View details for Prepare presentation',
    })

    await user.click(
      within(taskCard).getByRole('button', { name: 'Edit' }),
    )

    const titleInput = screen.getByLabelText('Task title')
    const descriptionInput = screen.getByLabelText('Description')

    await user.clear(titleInput)
    await user.type(titleInput, 'Updated presentation')

    await user.clear(descriptionInput)
    await user.type(
      descriptionInput,
      'The updated presentation description.',
    )

    await user.click(screen.getByRole('button', { name: 'Save task' }))

    expect(
      await screen.findByRole('button', {
        name: 'View details for Updated presentation',
      }),
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      '/api/project-boards/1/tasks/1',
      expect.objectContaining({
        method: 'PUT',
        credentials: 'include',
        body: JSON.stringify({
          title: 'Updated presentation',
          description: 'The updated presentation description.',
          status: 'BACKLOG',
        }),
      }),
    )
  })

  it('deletes a task after confirmation', async () => {
    const user = userEvent.setup()
    const confirmMock = vi
      .spyOn(window, 'confirm')
      .mockReturnValue(true)

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    const taskCard = await screen.findByRole('button', {
      name: 'View details for Prepare presentation',
    })

    await user.click(
      within(taskCard).getByRole('button', { name: 'Delete' }),
    )

    expect(confirmMock).toHaveBeenCalledWith(
      'Are you sure you want to delete the task "Prepare presentation"?',
    )

    expect(
      await screen.findAllByText('No tasks yet.'),
    ).toHaveLength(4)

    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      '/api/project-boards/1/tasks/1',
      {
        method: 'DELETE',
        credentials: 'include',
      },
    )
  })

  it('does not delete a task when deletion is cancelled', async () => {
    const user = userEvent.setup()

    vi.spyOn(window, 'confirm').mockReturnValue(false)

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    const taskCard = await screen.findByRole('button', {
      name: 'View details for Prepare presentation',
    })

    await user.click(
      within(taskCard).getByRole('button', { name: 'Delete' }),
    )

    expect(fetchMock).toHaveBeenCalledTimes(3)

    expect(
      screen.getByRole('button', {
        name: 'View details for Prepare presentation',
      }),
    ).toBeInTheDocument()
  })

  it('updates the status of a task', async () => {
    const user = userEvent.setup()
    const updatedTask = {
      ...testTask,
      status: 'IN_PROGRESS',
    }

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [updatedTask],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    await screen.findByRole('button', {
      name: 'View details for Prepare presentation',
    })

    await user.selectOptions(
      screen.getByLabelText('Status'),
      'IN_PROGRESS',
    )

    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      '/api/project-boards/1/tasks/1',
      expect.objectContaining({
        method: 'PUT',
        credentials: 'include',
        body: JSON.stringify({
          title: 'Prepare presentation',
          description: 'Prepare the school presentation.',
          status: 'IN_PROGRESS',
        }),
      }),
    )

    expect(
      await screen.findByRole('button', {
        name: 'View details for Prepare presentation',
      }),
    ).toBeInTheDocument()
  })

  it('checks the maximum field lengths for a task', async () => {
    const user = userEvent.setup()

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    await user.click(
      screen.getByRole('button', { name: '+ New task' }),
    )

    expect(screen.getByLabelText('Task title')).toHaveAttribute(
      'maxLength',
      '100',
    )
    expect(screen.getByLabelText('Task title')).toBeRequired()

    expect(screen.getByLabelText('Description')).toHaveAttribute(
      'maxLength',
      '300',
    )
  })

  it('shows an error when tasks cannot be loaded', async () => {
    const user = userEvent.setup()

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not load tasks.',
    )
  })

  it('displays all four task board columns with tasks in the correct column', async () => {
    const user = userEvent.setup()

    const tasks = [
      { ...testTask, id: 1, status: 'BACKLOG' },
      { ...testTask, id: 2, title: 'Task due today', status: 'DUE_TODAY' },
      { ...testTask, id: 3, title: 'Task in progress', status: 'IN_PROGRESS' },
      { ...testTask, id: 4, title: 'Completed task', status: 'COMPLETED' },
    ]

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => tasks,
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    const columns = [
      ['Backlog', 'Prepare presentation'],
      ['Due today', 'Task due today'],
      ['In progress', 'Task in progress'],
      ['Completed', 'Completed task'],
    ]

    for (const [columnName, taskTitle] of columns) {
      const column = screen.getByRole('heading', {
        name: columnName,
      }).closest('section')

      expect(
        within(column).getByRole('button', {
          name: `View details for ${taskTitle}`,
        }),
      ).toBeInTheDocument()
    }
  })

  it('moves a task to another column using drag and drop', async () => {
    const user = userEvent.setup()

    const updatedTask = {
      ...testTask,
      status: 'IN_PROGRESS',
    }

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [updatedTask],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    const taskCard = await screen.findByRole('button', {
      name: 'View details for Prepare presentation',
    })

    const targetColumn = screen.getByRole('heading', {
      name: 'In progress',
    }).closest('section')

    const targetContent = targetColumn.querySelector(
      '.task-column-content',
    )

    const dataTransfer = {
      setData: vi.fn(),
      getData: vi.fn(() => '1'),
      effectAllowed: 'move',
      dropEffect: 'move',
    }

    fireEvent.dragStart(taskCard, { dataTransfer })
    fireEvent.dragOver(targetContent, { dataTransfer })
    fireEvent.drop(targetContent, { dataTransfer })

    expect(dataTransfer.setData).toHaveBeenCalledWith(
      'text/plain',
      '1',
    )

    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      '/api/project-boards/1/tasks/1',
      expect.objectContaining({
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Prepare presentation',
          description: 'Prepare the school presentation.',
          status: 'IN_PROGRESS',
        }),
      }),
    )

    expect(
      await within(targetColumn).findByRole('button', {
        name: 'View details for Prepare presentation',
      }),
    ).toBeInTheDocument()
  })

  it('shows an error when moving a task to another column fails', async () => {
    const user = userEvent.setup()

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    const taskCard = await screen.findByRole('button', {
      name: 'View details for Prepare presentation',
    })

    const targetColumn = screen.getByRole('heading', {
      name: 'In progress',
    }).closest('section')

    const targetContent = targetColumn.querySelector(
      '.task-column-content',
    )

    const dataTransfer = {
      setData: vi.fn(),
      getData: vi.fn(() => '1'),
      effectAllowed: 'move',
      dropEffect: 'move',
    }

    fireEvent.dragStart(taskCard, { dataTransfer })
    fireEvent.drop(targetContent, { dataTransfer })

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not update the task status.',
    )

    expect(fetchMock).toHaveBeenCalledTimes(4)
  })
})

describe('Flowly subtasks', () => {
  const testSubtask = {
    id: 1,
    taskId: 1,
    title: 'Define project goals',
    isCompleted: false,
    stepOrder: 1,
  }

  it('displays the checklist when opening task details', async () => {
    const user = userEvent.setup()

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    await user.click(
      await screen.findByRole('button', {
        name: 'View details for Prepare presentation',
      }),
    )

    const dialog = await screen.findByRole('dialog', {
      name: 'Task details',
    })

    expect(
      within(dialog).getByRole('heading', { name: 'Checklist' }),
    ).toBeInTheDocument()

    expect(
      within(dialog).getByText('No subtasks yet.'),
    ).toBeInTheDocument()

    expect(
      dialog.querySelector('.subtask-progress-fill'),
    ).toBeNull()

    const taskCard = screen.getByRole('button', {
      name: 'View details for Prepare presentation',
    })

    expect(
      taskCard.querySelector('.subtask-progress-fill'),
    ).toBeNull()

    expect(
      within(dialog).getByPlaceholderText('Enter a subtask...'),
    ).toHaveAttribute('maxLength', '100')

    expect(
      within(dialog).getByRole('button', { name: 'Add subtask' }),
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      '/api/project-boards/1/tasks/1/subtasks',
      { credentials: 'include' },
    )
  })

  it('adds a new subtask', async () => {
    const user = userEvent.setup()

    const newSubtask = {
      ...testSubtask,
      title: 'Define project goals',
    }

    const updatedTask = {
      ...testTask,
      totalSubtasks: 1,
      completedSubtasks: 0,
      progressPercentage: 0,
    }

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [newSubtask],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [updatedTask],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    await user.click(
      await screen.findByRole('button', {
        name: 'View details for Prepare presentation',
      }),
    )

    const dialog = await screen.findByRole('dialog', {
      name: 'Task details',
    })

    await user.type(
      within(dialog).getByPlaceholderText('Enter a subtask...'),
      'Define project goals',
    )

    await user.click(
      within(dialog).getByRole('button', { name: 'Add subtask' }),
    )

    expect(
      await within(dialog).findByText('Define project goals'),
    ).toBeInTheDocument()

    expect(
      within(dialog).getByText('0%'),
    ).toBeInTheDocument()

    expect(
      dialog.querySelector('.subtask-progress-fill'),
    ).toHaveStyle({ width: '0%' })

    const taskCard = screen.getByRole('button', {
      name: 'View details for Prepare presentation',
    })

    expect(
      await within(taskCard).findByText('0%'),
    ).toBeInTheDocument()

    expect(
      taskCard.querySelector('.subtask-progress-fill'),
    ).toHaveStyle({ width: '0%' })

    expect(fetchMock).toHaveBeenNthCalledWith(
      5,
      '/api/project-boards/1/tasks/1/subtasks',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Define project goals',
          stepOrder: 1,
        }),
      }),
    )
  })

  it('marks a subtask as completed', async () => {
    const user = userEvent.setup()

    const completedSubtask = {
      ...testSubtask,
      isCompleted: true,
    }

    const updatedTask = {
      ...testTask,
      totalSubtasks: 1,
      completedSubtasks: 1,
      progressPercentage: 100,
    }

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testSubtask],
      })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [completedSubtask],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [updatedTask],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    await user.click(
      await screen.findByRole('button', {
        name: 'View details for Prepare presentation',
      }),
    )

    const dialog = await screen.findByRole('dialog', {
      name: 'Task details',
    })

    const checkbox = await within(dialog).findByRole('checkbox', {
      name: 'Define project goals',
    })

    await user.click(checkbox)

    expect(
      await within(dialog).findByText('100%'),
    ).toBeInTheDocument()

    const taskCard = screen.getByRole('button', {
      name: 'View details for Prepare presentation',
    })

    expect(
      await within(taskCard).findByText('100%'),
    ).toBeInTheDocument()

    expect(
      taskCard.querySelector('.subtask-progress-fill'),
    ).toHaveStyle({ width: '100%' })

    expect(fetchMock).toHaveBeenNthCalledWith(
      5,
      '/api/project-boards/1/tasks/1/subtasks/1',
      expect.objectContaining({
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Define project goals',
          isCompleted: true,
          stepOrder: 1,
        }),
      }),
    )
  })

  it('calculates 50% progress when one of two subtasks is completed', async () => {
    const user = userEvent.setup()

    const secondSubtask = {
      id: 2,
      taskId: 1,
      title: 'Create project outline',
      isCompleted: false,
      stepOrder: 2,
    }

    const completedSubtask = {
      ...testSubtask,
      isCompleted: true,
    }

    const updatedTask = {
      ...testTask,
      totalSubtasks: 2,
      completedSubtasks: 1,
      progressPercentage: 50,
    }

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testSubtask, secondSubtask],
      })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [completedSubtask, secondSubtask],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [updatedTask],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    await user.click(
      await screen.findByRole('button', {
        name: 'View details for Prepare presentation',
      }),
    )

    const dialog = await screen.findByRole('dialog', {
      name: 'Task details',
    })

    const checkbox = await within(dialog).findByRole('checkbox', {
      name: 'Define project goals',
    })

    await user.click(checkbox)

    expect(
      await within(dialog).findByText('50%'),
    ).toBeInTheDocument()

    const taskCard = screen.getByRole('button', {
      name: 'View details for Prepare presentation',
    })

    expect(
      await within(taskCard).findByText('50%'),
    ).toBeInTheDocument()

    expect(
      taskCard.querySelector('.subtask-progress-fill'),
    ).toHaveStyle({ width: '50%' })
  })

  it('edits an existing subtask', async () => {
    const user = userEvent.setup()

    const updatedSubtask = {
      ...testSubtask,
      title: 'Review project goals',
    }

    const updatedTask = {
      ...testTask,
      totalSubtasks: 1,
      completedSubtasks: 0,
      progressPercentage: 0,
    }

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testSubtask],
      })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [updatedSubtask],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [updatedTask],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    await user.click(
      await screen.findByRole('button', {
        name: 'View details for Prepare presentation',
      }),
    )

    const dialog = await screen.findByRole('dialog', {
      name: 'Task details',
    })

    await within(dialog).findByText('Define project goals')

    await user.click(
      within(dialog).getByRole('button', { name: 'Edit' }),
    )

    const titleInput = within(dialog).getByRole('textbox', {
      name: 'Edit subtask title',
    })

    await user.clear(titleInput)
    await user.type(titleInput, 'Review project goals')

    await user.click(
      within(dialog).getByRole('button', { name: 'Save' }),
    )

    expect(
      await within(dialog).findByText('Review project goals'),
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenNthCalledWith(
      5,
      '/api/project-boards/1/tasks/1/subtasks/1',
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: 'Review project goals',
          isCompleted: false,
          stepOrder: 1,
        }),
      },
    )
  })

  it('deletes a subtask after confirmation and removes the progress bar when the last subtask is deleted', async () => {
    const user = userEvent.setup()

    const confirmMock = vi
      .spyOn(window, 'confirm')
      .mockReturnValue(true)

    const taskWithSubtask = {
      ...testTask,
      totalSubtasks: 1,
      completedSubtasks: 0,
      progressPercentage: 0,
    }

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [taskWithSubtask],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testSubtask],
      })
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    const taskCard = await screen.findByRole('button', {
      name: 'View details for Prepare presentation',
    })

    expect(
      taskCard.querySelector('.subtask-progress-fill'),
    ).toBeInTheDocument()

    await user.click(taskCard)

    const dialog = await screen.findByRole('dialog', {
      name: 'Task details',
    })

    await within(dialog).findByText('Define project goals')

    await user.click(
      within(dialog).getByRole('button', { name: 'Delete' }),
    )

    expect(confirmMock).toHaveBeenCalledWith(
      'Are you sure you want to delete "Define project goals"?',
    )

    expect(
      await within(dialog).findByText('No subtasks yet.'),
    ).toBeInTheDocument()

    expect(
      dialog.querySelector('.subtask-progress-fill'),
    ).toBeNull()

    expect(
      taskCard.querySelector('.subtask-progress-fill'),
    ).toBeNull()

    expect(fetchMock).toHaveBeenNthCalledWith(
      5,
      '/api/project-boards/1/tasks/1/subtasks/1',
      {
        method: 'DELETE',
        credentials: 'include',
      },
    )
  })

  it('does not delete a subtask when deletion is cancelled', async () => {
    const user = userEvent.setup()

    const confirmMock = vi
      .spyOn(window, 'confirm')
      .mockReturnValue(false)

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testSubtask],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    await user.click(
      await screen.findByRole('button', {
        name: 'View details for Prepare presentation',
      }),
    )

    const dialog = await screen.findByRole('dialog', {
      name: 'Task details',
    })

    await within(dialog).findByText('Define project goals')

    await user.click(
      within(dialog).getByRole('button', { name: 'Delete' }),
    )

    expect(confirmMock).toHaveBeenCalled()

    expect(fetchMock).toHaveBeenCalledTimes(4)

    expect(
      within(dialog).getByText('Define project goals'),
    ).toBeInTheDocument()
  })

  it('shows an error when adding a subtask fails', async () => {
    const user = userEvent.setup()

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testProject],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [testTask],
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)
    await openProject(user)

    await user.click(
      await screen.findByRole('button', {
        name: 'View details for Prepare presentation',
      }),
    )

    const dialog = await screen.findByRole('dialog', {
      name: 'Task details',
    })

    await user.type(
      within(dialog).getByPlaceholderText('Enter a subtask...'),
      'Define project goals',
    )

    await user.click(
      within(dialog).getByRole('button', { name: 'Add subtask' }),
    )

    expect(
      await within(dialog).findByText('Could not add the subtask.'),
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenCalledTimes(5)
  })
})
