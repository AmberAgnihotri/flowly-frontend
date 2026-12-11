
import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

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
