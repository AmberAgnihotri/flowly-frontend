import { screen, within } from '@testing-library/react'

export async function logIn(user) {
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

export async function openProject(user) {
  const projectHeading = await screen.findByRole('heading', {
    name: '# School project',
  })
  const projectCard = projectHeading.closest('article')

  await user.click(
    within(projectCard).getByRole('button', { name: 'Open project' }),
  )

  await screen.findByRole('heading', { name: 'Tasks' })
}

export const testProject = { id: 1, name: 'School project' }

export const testTask = {
  id: 1,
  projectBoardId: 1,
  title: 'Prepare presentation',
  description: 'Prepare the school presentation.',
  status: 'BACKLOG',
  completedSubtasks: 0,
  totalSubtasks: 0,
  progressPercentage: 0,
}