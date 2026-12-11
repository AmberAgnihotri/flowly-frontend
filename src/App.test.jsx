
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

afterEach(() => {
  vi.restoreAllMocks()
})

async function logIn(user) {
  await user.click(
    within(screen.getByRole('navigation')).getByRole('button', {
      name: 'Log in',
    }),
  )

  await user.type(screen.getByLabelText('Username'), 'testuser')
  await user.type(screen.getByLabelText('Password'), 'StrongPass123')

  await user.click(
    within(screen.getByRole('main')).getByRole('button', {
      name: 'Log in',
    }),
  )
}

async function openProject(user) {
  const projectHeading = await screen.findByRole('heading', {
    name: '# School project',
  })
  const projectCard = projectHeading.closest('article')

  await user.click(
    within(projectCard).getByRole('button', { name: 'Open project' }),
  )

  await screen.findByRole('heading', { name: 'Tasks' })
}

const testProject = { id: 1, name: 'School project' }

const testTask = {
  id: 1,
  projectBoardId: 1,
  title: 'Prepare presentation',
  description: 'Prepare the school presentation.',
  status: 'BACKLOG',
  completedSubtasks: 0,
  totalSubtasks: 0,
  progressPercentage: 0,
}

describe('Flowly home page', () => {
  it('displays the welcome message', () => {
    render(<App />)

    expect(
      screen.getByRole('heading', { name: 'Welcome to Flowly' }),
    ).toBeInTheDocument()
  })

  it('navigates to the login page', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(
      within(screen.getByRole('navigation')).getByRole('button', {
        name: 'Log in',
      }),
    )

    expect(
      screen.getByRole('heading', { name: 'Log in' }),
    ).toBeInTheDocument()

    expect(screen.getByLabelText('Username')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
  })

  it('navigates to the registration page', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(
      within(screen.getByRole('navigation')).getByRole('button', {
        name: 'Sign up',
      }),
    )

    expect(
      screen.getByRole('heading', { name: 'Sign up' }),
    ).toBeInTheDocument()

    expect(screen.getByLabelText('Username')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByLabelText('Confirm password')).toBeInTheDocument()
  })
})

describe('Flowly registration', () => {
  it('rejects passwords that do not match', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)

    await user.click(
      within(screen.getByRole('navigation')).getByRole('button', {
        name: 'Sign up',
      }),
    )

    await user.type(screen.getByLabelText('Username'), 'testuser')
    await user.type(screen.getByLabelText('Password'), 'StrongPass123')
    await user.type(
      screen.getByLabelText('Confirm password'),
      'DifferentPass123',
    )

    await user.click(
      within(screen.getByRole('main')).getByRole('button', {
        name: 'Sign up',
      }),
    )

    expect(screen.getByRole('status')).toHaveTextContent(
      'Passwords do not match.',
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('successfully registers an account', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue({ status: 201 })
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)

    await user.click(
      within(screen.getByRole('navigation')).getByRole('button', {
        name: 'Sign up',
      }),
    )

    await user.type(screen.getByLabelText('Username'), 'testuser')
    await user.type(screen.getByLabelText('Password'), 'StrongPass123')
    await user.type(
      screen.getByLabelText('Confirm password'),
      'StrongPass123',
    )

    await user.click(
      within(screen.getByRole('main')).getByRole('button', {
        name: 'Sign up',
      }),
    )

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Account created! You can now log in.',
    )

    expect(
      screen.getByRole('heading', { name: 'Log in' }),
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    )
  })

  it('shows an error when the username is already taken', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue({ status: 409 })
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)

    await user.click(
      within(screen.getByRole('navigation')).getByRole('button', {
        name: 'Sign up',
      }),
    )

    await user.type(screen.getByLabelText('Username'), 'existinguser')
    await user.type(screen.getByLabelText('Password'), 'StrongPass123')
    await user.type(
      screen.getByLabelText('Confirm password'),
      'StrongPass123',
    )

    await user.click(
      within(screen.getByRole('main')).getByRole('button', {
        name: 'Sign up',
      }),
    )

    expect(await screen.findByRole('status')).toHaveTextContent(
      'This username is already taken.',
    )

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/register',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    )
  })
})

describe('Flowly login', () => {
  it('shows an error when the login credentials are incorrect', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue({ status: 401 })
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)

    await user.click(
      within(screen.getByRole('navigation')).getByRole('button', {
        name: 'Log in',
      }),
    )

    await user.type(screen.getByLabelText('Username'), 'testuser')
    await user.type(screen.getByLabelText('Password'), 'WrongPass123')

    await user.click(
      within(screen.getByRole('main')).getByRole('button', {
        name: 'Log in',
      }),
    )

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Invalid username or password.',
    )

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    )
  })

  it('shows an error when access is forbidden', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue({ status: 403 })
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)

    await user.click(
      within(screen.getByRole('navigation')).getByRole('button', {
        name: 'Log in',
      }),
    )

    await user.type(screen.getByLabelText('Username'), 'testuser')
    await user.type(screen.getByLabelText('Password'), 'StrongPass123')

    await user.click(
      within(screen.getByRole('main')).getByRole('button', {
        name: 'Log in',
      }),
    )

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Invalid username or password.',
    )

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    )
  })

  it('shows an error when the backend cannot be reached', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockRejectedValue(
      new Error('Network error'),
    )
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)

    await user.click(
      within(screen.getByRole('navigation')).getByRole('button', {
        name: 'Log in',
      }),
    )

    await user.type(screen.getByLabelText('Username'), 'testuser')
    await user.type(screen.getByLabelText('Password'), 'StrongPass123')

    await user.click(
      within(screen.getByRole('main')).getByRole('button', {
        name: 'Log in',
      }),
    )

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Could not connect to the server. Please check whether the backend is running.',
    )

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/login',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    )
  })
})

describe('Flowly projectboards', () => {
  it('loads and displays projectboards after login', async () => {
    const user = userEvent.setup()
    const projects = [
      { id: 1, name: 'School project' },
      { id: 2, name: 'Personal project' },
    ]

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => projects,
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)

    expect(
      await screen.findByRole('heading', { name: '# School project' }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole('heading', { name: '# Personal project' }),
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/project-boards',
      { credentials: 'include' },
    )
  })

  it('shows a message when there are no projectboards', async () => {
    const user = userEvent.setup()

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)

    expect(
      await screen.findByText(
        "You don't have any projects yet. Create your first project!",
      ),
    ).toBeInTheDocument()
  })

  it('creates a new projectboard', async () => {
    const user = userEvent.setup()
    const newProject = { id: 3, name: 'New project' }

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [newProject],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)

    await user.click(
      await screen.findByRole('button', { name: '+ New project' }),
    )

    await user.type(
      screen.getByLabelText('Project name'),
      'New project',
    )

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByRole('heading', { name: '# New project' }),
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      '/api/project-boards',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'New project' }),
      }),
    )
  })

  it('edits an existing projectboard', async () => {
    const user = userEvent.setup()
    const originalProject = { id: 1, name: 'Old project' }
    const updatedProject = { id: 1, name: 'Updated project' }

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [originalProject],
      })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [updatedProject],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)

    const projectHeading = await screen.findByRole('heading', {
      name: '# Old project',
    })
    const projectCard = projectHeading.closest('article')

    await user.click(
      within(projectCard).getByRole('button', { name: 'Edit' }),
    )

    const projectNameInput = screen.getByLabelText('Project name')

    await user.clear(projectNameInput)
    await user.type(projectNameInput, 'Updated project')

    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByRole('heading', { name: '# Updated project' }),
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      '/api/project-boards/1',
      expect.objectContaining({
        method: 'PUT',
        credentials: 'include',
        body: JSON.stringify({ name: 'Updated project' }),
      }),
    )
  })

  it('deletes a projectboard after confirmation', async () => {
    const user = userEvent.setup()
    const project = { id: 1, name: 'Project to delete' }
    const confirmMock = vi
      .spyOn(window, 'confirm')
      .mockReturnValue(true)

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [project],
      })
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)

    const projectHeading = await screen.findByRole('heading', {
      name: '# Project to delete',
    })
    const projectCard = projectHeading.closest('article')

    await user.click(
      within(projectCard).getByRole('button', { name: 'Delete' }),
    )

    expect(confirmMock).toHaveBeenCalledWith(
      'Are you sure you want to delete the project "Project to delete"?',
    )

    expect(
      await screen.findByText(
        "You don't have any projects yet. Create your first project!",
      ),
    ).toBeInTheDocument()

    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      '/api/project-boards/1',
      {
        method: 'DELETE',
        credentials: 'include',
      },
    )
  })

  it('does not delete a projectboard when deletion is cancelled', async () => {
    const user = userEvent.setup()
    const project = { id: 1, name: 'Keep this project' }

    vi.spyOn(window, 'confirm').mockReturnValue(false)

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [project],
      })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)

    const projectHeading = await screen.findByRole('heading', {
      name: '# Keep this project',
    })
    const projectCard = projectHeading.closest('article')

    await user.click(
      within(projectCard).getByRole('button', { name: 'Delete' }),
    )

    expect(fetchMock).toHaveBeenCalledTimes(2)

    expect(
      screen.getByRole('heading', { name: '# Keep this project' }),
    ).toBeInTheDocument()
  })

  it('shows an error when projectboards cannot be loaded', async () => {
    const user = userEvent.setup()

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ status: 204 })
      .mockResolvedValueOnce({ status: 401, ok: false })

    vi.stubGlobal('fetch', fetchMock)

    render(<App />)
    await logIn(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Your session has expired. Please log in again.',
    )
  })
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
})
