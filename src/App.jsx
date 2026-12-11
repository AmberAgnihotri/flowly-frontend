
import { useCallback, useState } from 'react'
import './App.css'

const taskStatuses = [
  { value: 'BACKLOG', label: 'Backlog' },
  { value: 'DUE_TODAY', label: 'Due today' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'COMPLETED', label: 'Completed' },
]

function App() {
  const [page, setPage] = useState('home')
  const [isLogin, setIsLogin] = useState(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const [projects, setProjects] = useState([])
  const [loadingProjects, setLoadingProjects] = useState(false)
  const [projectMessage, setProjectMessage] = useState('')
  const [projectFormOpen, setProjectFormOpen] = useState(false)
  const [projectName, setProjectName] = useState('')
  const [editingProjectId, setEditingProjectId] = useState(null)
  const [savingProject, setSavingProject] = useState(false)

  const [selectedProject, setSelectedProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [draggedTaskId, setDraggedTaskId] = useState(null)
  const [loadingTasks, setLoadingTasks] = useState(false)
  const [taskMessage, setTaskMessage] = useState('')
  const [taskFormOpen, setTaskFormOpen] = useState(false)
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDescription, setTaskDescription] = useState('')
  const [taskStatus, setTaskStatus] = useState('BACKLOG')
  const [editingTaskId, setEditingTaskId] = useState(null)
  const [savingTask, setSavingTask] = useState(false)

  // Task details
  const [selectedTask, setSelectedTask] = useState(null)
  const [subtasks, setSubtasks] = useState([])
  const [loadingSubtasks, setLoadingSubtasks] = useState(false)
  const [subtaskMessage, setSubtaskMessage] = useState('')
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('')
  const [savingSubtask, setSavingSubtask] = useState(false)
  const [editingSubtaskId, setEditingSubtaskId] = useState(null)
  const [editingSubtaskTitle, setEditingSubtaskTitle] = useState('')

  const loadProjects = useCallback(async () => {
    setLoadingProjects(true)
    setProjectMessage('')

    try {
      const response = await fetch('/api/project-boards', {
        credentials: 'include',
      })

      if (response.ok) {
        setProjects(await response.json())
      } else if (response.status === 401 || response.status === 403) {
        setProjectMessage('Your session has expired. Please log in again.')
      } else {
        setProjectMessage('Could not load projects.')
      }
    } catch {
      setProjectMessage('Could not connect to the server.')
    } finally {
      setLoadingProjects(false)
    }
  }, [])

  const loadTasks = useCallback(async (projectId) => {
    setLoadingTasks(true)
    setTaskMessage('')

    try {
      const response = await fetch(
        `/api/project-boards/${projectId}/tasks`,
        { credentials: 'include' },
      )

      if (response.ok) {
        setTasks(await response.json())
      } else if (response.status === 401 || response.status === 403) {
        setTaskMessage('Your session has expired. Please log in again.')
      } else if (response.status === 404) {
        setTaskMessage('Project not found.')
      } else {
        setTaskMessage('Could not load tasks.')
      }
    } catch {
      setTaskMessage('Could not connect to the server.')
    } finally {
      setLoadingTasks(false)
    }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')

    if (!isLogin && password !== confirmPassword) {
      setMessage('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(
        `/api/auth/${isLogin ? 'login' : 'register'}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ username, password }),
        },
      )

      if (isLogin && response.status === 204) {
        setPassword('')
        setConfirmPassword('')
        setMessage('')
        await loadProjects()
        setPage('dashboard')
      } else if (!isLogin && response.status === 201) {
        setMessage('Account created! You can now log in.')
        setPassword('')
        setConfirmPassword('')
        setIsLogin(true)
        setPage('login')
      } else if (response.status === 409) {
        setMessage('This username is already taken.')
      } else if (response.status === 401 || response.status === 403) {
        setMessage('Invalid username or password.')
      } else if (response.status === 400) {
        setMessage('Please check your input. Your password must contain at least 10 characters.')
      } else {
        setMessage('Login or registration failed. Please try again.')
      }
    } catch {
      setMessage('Could not connect to the server. Please check whether the backend is running.')
    } finally {
      setLoading(false)
    }
  }

  function navigateTo(nextPage) {
    setPage(nextPage)
    setIsLogin(nextPage === 'login')
    setUsername('')
    setPassword('')
    setConfirmPassword('')
    setMessage('')
  }

  async function handleLogout() {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })

      if (response.status === 204) {
        setPage('home')
        setIsLogin(false)
        setUsername('')
        setPassword('')
        setConfirmPassword('')
        setProjects([])
        setSelectedProject(null)
        setSelectedTask(null)
        setTasks([])
        setMessage('')
      } else {
        setMessage('Logout failed. Please try again.')
      }
    } catch {
      setMessage('Could not connect to the server.')
    }
  }

  function openNewProjectForm() {
    setProjectName('')
    setEditingProjectId(null)
    setProjectMessage('')
    setProjectFormOpen(true)
  }

  function openEditProjectForm(project) {
    setProjectName(project.name)
    setEditingProjectId(project.id)
    setProjectMessage('')
    setProjectFormOpen(true)
  }

  function closeProjectForm() {
    setProjectFormOpen(false)
    setProjectName('')
    setEditingProjectId(null)
  }

  async function handleSaveProject(event) {
    event.preventDefault()
    setProjectMessage('')

    const trimmedName = projectName.trim()

    if (!trimmedName) {
      setProjectMessage('Please enter a project name.')
      return
    }

    setSavingProject(true)

    const isEditing = editingProjectId !== null
    const url = isEditing
      ? `/api/project-boards/${editingProjectId}`
      : '/api/project-boards'

    try {
      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name: trimmedName }),
      })

      if (response.ok) {
        closeProjectForm()
        await loadProjects()
      } else if (response.status === 400) {
        setProjectMessage('The project name is invalid.')
      } else if (response.status === 401 || response.status === 403) {
        setProjectMessage('Your session has expired. Please log in again.')
      } else {
        setProjectMessage('Could not save the project. Please try again.')
      }
    } catch {
      setProjectMessage('Could not connect to the server.')
    } finally {
      setSavingProject(false)
    }
  }

  async function handleDeleteProject(project) {
    const confirmed = window.confirm(
      `Are you sure you want to delete the project "${project.name}"?`,
    )

    if (!confirmed) return

    setProjectMessage('')

    try {
      const response = await fetch(`/api/project-boards/${project.id}`, {
        method: 'DELETE',
        credentials: 'include',
      })

      if (response.status === 204) {
        await loadProjects()
      } else if (response.status === 401 || response.status === 403) {
        setProjectMessage('Your session has expired. Please log in again.')
      } else {
        setProjectMessage('Could not delete the project.')
      }
    } catch {
      setProjectMessage('Could not connect to the server.')
    }
  }

  function openProject(project) {
    setSelectedProject(project)
    setTasks([])
    setSelectedTask(null)
    closeTaskForm()
    loadTasks(project.id)
  }

  function closeProject() {
    setSelectedProject(null)
    setTasks([])
    setSelectedTask(null)
    setTaskMessage('')
    closeTaskForm()
  }

  function openNewTaskForm() {
    setTaskTitle('')
    setTaskDescription('')
    setTaskStatus('BACKLOG')
    setEditingTaskId(null)
    setTaskMessage('')
    setTaskFormOpen(true)
  }

  function openEditTaskForm(task) {
    setTaskTitle(task.title)
    setTaskDescription(task.description || '')
    setTaskStatus(task.status)
    setEditingTaskId(task.id)
    setTaskMessage('')
    setTaskFormOpen(true)
  }

  function closeTaskForm() {
    setTaskFormOpen(false)
    setTaskTitle('')
    setTaskDescription('')
    setTaskStatus('BACKLOG')
    setEditingTaskId(null)
  }

  // Update task progress in both the task details and project board
  function updateTaskProgress(taskId, subtaskList) {
    const totalSubtasks = subtaskList.length
    const completedSubtasks = subtaskList.filter(
      (subtask) => subtask.isCompleted,
    ).length

    const progressPercentage =
      totalSubtasks === 0
        ? 0
        : Math.floor((completedSubtasks / totalSubtasks) * 100)

    const progressData = {
      completedSubtasks,
      totalSubtasks,
      progressPercentage,
    }

    setSelectedTask((currentTask) =>
      currentTask?.id === taskId
        ? { ...currentTask, ...progressData }
        : currentTask,
    )

    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === taskId
          ? { ...task, ...progressData }
          : task,
      ),
    )
  }

  // Open and close task details
  async function openTaskDetails(task) {
    setSelectedTask(task)
    setSubtasks([])
    setSubtaskMessage('')
    setNewSubtaskTitle('')
    setLoadingSubtasks(true)

    try {
      const response = await fetch(
        `/api/project-boards/${selectedProject.id}/tasks/${task.id}/subtasks`,
        {
          credentials: 'include',
        },
      )

      if (response.ok) {
        const data = await response.json()
        setSubtasks(data)
        updateTaskProgress(task.id, data)
      } else {
        setSubtaskMessage('Could not load subtasks.')
      }
    } catch {
      setSubtaskMessage('Could not connect to the server.')
    } finally {
      setLoadingSubtasks(false)
    }
  }

  function closeTaskDetails() {
    setSelectedTask(null)
  }

  async function handleAddSubtask(event) {
    event.preventDefault()
    setSubtaskMessage('')

    const trimmedTitle = newSubtaskTitle.trim()

    if (!trimmedTitle) {
      setSubtaskMessage('Please enter a subtask title.')
      return
    }

    if (trimmedTitle.length > 100) {
      setSubtaskMessage('Subtask title cannot exceed 100 characters.')
      return
    }

    setSavingSubtask(true)

    try {
      const response = await fetch(
        `/api/project-boards/${selectedProject.id}/tasks/${selectedTask.id}/subtasks`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            title: trimmedTitle,
            stepOrder: subtasks.length + 1,
          }),
        },
      )

      if (response.ok) {
        setNewSubtaskTitle('')
        await openTaskDetails(selectedTask)
        await loadTasks(selectedProject.id)
      } else {
        setSubtaskMessage('Could not add the subtask.')
      }
    } catch {
      setSubtaskMessage('Could not connect to the server.')
    } finally {
      setSavingSubtask(false)
    }
  }

  async function handleToggleSubtask(subtask) {
    setSubtaskMessage('')

    try {
      const response = await fetch(
        `/api/project-boards/${selectedProject.id}/tasks/${selectedTask.id}/subtasks/${subtask.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            title: subtask.title,
            isCompleted: !subtask.isCompleted,
            stepOrder: subtask.stepOrder,
          }),
        },
      )

      if (response.ok) {
        await openTaskDetails(selectedTask)
        await loadTasks(selectedProject.id)
      } else {
        setSubtaskMessage('Could not update the subtask.')
      }
    } catch {
      setSubtaskMessage('Could not connect to the server.')
    }
  }

  async function handleSaveSubtask(subtask) {
    setSubtaskMessage('')

    const trimmedTitle = editingSubtaskTitle.trim()

    if (!trimmedTitle) {
      setSubtaskMessage('Please enter a subtask title.')
      return
    }

    if (trimmedTitle.length > 100) {
      setSubtaskMessage('Subtask title cannot exceed 100 characters.')
      return
    }

    setSavingSubtask(true)

    try {
      const response = await fetch(
        `/api/project-boards/${selectedProject.id}/tasks/${selectedTask.id}/subtasks/${subtask.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            title: trimmedTitle,
            isCompleted: subtask.isCompleted,
            stepOrder: subtask.stepOrder,
          }),
        },
      )

      if (response.ok) {
        setEditingSubtaskId(null)
        setEditingSubtaskTitle('')
        await openTaskDetails(selectedTask)
        await loadTasks(selectedProject.id)
      } else {
        setSubtaskMessage('Could not update the subtask.')
      }
    } catch {
      setSubtaskMessage('Could not connect to the server.')
    } finally {
      setSavingSubtask(false)
    }
  }

  async function handleDeleteSubtask(subtask) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${subtask.title}"?`,
    )

    if (!confirmed) return

    setSubtaskMessage('')

    try {
      const response = await fetch(
        `/api/project-boards/${selectedProject.id}/tasks/${selectedTask.id}/subtasks/${subtask.id}`,
        {
          method: 'DELETE',
          credentials: 'include',
        },
      )

      if (response.status === 204) {
        await openTaskDetails(selectedTask)
        await loadTasks(selectedProject.id)
      } else {
        setSubtaskMessage('Could not delete the subtask.')
      }
    } catch {
      setSubtaskMessage('Could not connect to the server.')
    }
  }

  async function handleSaveTask(event) {
    event.preventDefault()
    setTaskMessage('')

    const trimmedTitle = taskTitle.trim()

    if (!trimmedTitle) {
      setTaskMessage('Please enter a task title.')
      return
    }

    if (trimmedTitle.length > 100) {
      setTaskMessage('Task title cannot exceed 100 characters.')
      return
    }

    if (taskDescription.length > 300) {
      setTaskMessage('Task description cannot exceed 300 characters.')
      return
    }

    setSavingTask(true)

    const isEditing = editingTaskId !== null
    const url = isEditing
      ? `/api/project-boards/${selectedProject.id}/tasks/${editingTaskId}`
      : `/api/project-boards/${selectedProject.id}/tasks`

    try {
      const response = await fetch(url, {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          title: trimmedTitle,
          description: taskDescription.trim(),
          status: taskStatus,
        }),
      })

      if (response.ok) {
        closeTaskForm()
        await loadTasks(selectedProject.id)
      } else if (response.status === 400) {
        setTaskMessage('Please check the task details.')
      } else if (response.status === 401 || response.status === 403) {
        setTaskMessage('Your session has expired. Please log in again.')
      } else if (response.status === 404) {
        setTaskMessage('Project or task not found.')
      } else {
        setTaskMessage('Could not save the task. Please try again.')
      }
    } catch {
      setTaskMessage('Could not connect to the server.')
    } finally {
      setSavingTask(false)
    }
  }

  async function handleUpdateTaskStatus(task, newStatus) {
    setTaskMessage('')

    try {
      const response = await fetch(
        `/api/project-boards/${selectedProject.id}/tasks/${task.id}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            title: task.title,
            description: task.description || '',
            status: newStatus,
          }),
        },
      )

      if (response.ok) {
        await loadTasks(selectedProject.id)
      } else {
        setTaskMessage('Could not update the task status.')
      }
    } catch {
      setTaskMessage('Could not connect to the server.')
    }
  }

  // Drag-and-drop functionality
  function handleDragStart(event, task) {
    setDraggedTaskId(task.id)
    event.dataTransfer.setData('text/plain', String(task.id))
    event.dataTransfer.effectAllowed = 'move'
  }

  function handleDragEnd() {
    setDraggedTaskId(null)
  }

  async function handleDrop(event, newStatus) {
    event.preventDefault()

    const taskId = Number(event.dataTransfer.getData('text/plain'))
    const task = tasks.find((currentTask) => currentTask.id === taskId)

    setDraggedTaskId(null)

    if (!task || task.status === newStatus) {
      return
    }

    await handleUpdateTaskStatus(task, newStatus)
  }

  async function handleDeleteTask(task) {
    const confirmed = window.confirm(
      `Are you sure you want to delete the task "${task.title}"?`,
    )

    if (!confirmed) return

    setTaskMessage('')

    try {
      const response = await fetch(
        `/api/project-boards/${selectedProject.id}/tasks/${task.id}`,
        {
          method: 'DELETE',
          credentials: 'include',
        },
      )

      if (response.status === 204) {
        if (selectedTask?.id === task.id) {
          closeTaskDetails()
        }

        await loadTasks(selectedProject.id)
      } else if (response.status === 404) {
        setTaskMessage('Task not found.')
      } else {
        setTaskMessage('Could not delete the task.')
      }
    } catch {
      setTaskMessage('Could not connect to the server.')
    }
  }

  return (
    <div className="app">
      {page !== 'dashboard' && (
        <header className="navbar">
          <button
            type="button"
            className="brand-button"
            onClick={() => navigateTo('home')}
          >
            <span className="flowly-logo" aria-hidden="true" />
            Flowly
          </button>

          <nav className="nav-actions">
            <button
              type="button"
              className={page === 'login' ? 'nav-button active' : 'nav-button'}
              onClick={() => navigateTo('login')}
            >
              Log in
            </button>

            <button
              type="button"
              className={page === 'register' ? 'nav-button active' : 'nav-button'}
              onClick={() => navigateTo('register')}
            >
              Sign up
            </button>
          </nav>
        </header>
      )}

      {page === 'home' && (
        <main className="home-page">
          <section className="welcome-card">
            <h1>Welcome to Flowly</h1>
            <p className="home-description">
              A simple place to organize your projects and keep track of your tasks.
            </p>

            <div className="home-features">
              <article className="home-feature">
                <div className="feature-visual feature-visual-green" />
                <h2>Organize projects</h2>
                <p>Keep all your projects organized in one place.</p>
              </article>

              <article className="home-feature">
                <div className="feature-visual feature-visual-beige" />
                <h2>Manage tasks</h2>
                <p>Break your work into tasks and keep track of what needs to be done.</p>
              </article>

              <article className="home-feature">
                <div className="feature-visual feature-visual-lavender" />
                <h2>Track progress</h2>
                <p>See the progress of your projects at a glance.</p>
              </article>
            </div>

            <p className="home-footer">
              Create an account or log in to get started.
            </p>
          </section>
        </main>
      )}

      {(page === 'login' || page === 'register') && (
        <main className="register-page">
          <form className="register-card" onSubmit={handleSubmit}>
            <h1 className="form-title">{isLogin ? 'Log in' : 'Sign up'}</h1>

            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              maxLength={100}
              required
            />

            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={isLogin ? undefined : 10}
              maxLength={72}
              required
            />

            {!isLogin && (
              <>
                <label htmlFor="confirmPassword">Confirm password</label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  minLength={10}
                  maxLength={72}
                  required
                />
              </>
            )}

            <button type="submit" disabled={loading}>
              {loading ? 'Please wait...' : isLogin ? 'Log in' : 'Sign up'}
            </button>

            {message && <p className="message" role="status">{message}</p>}
          </form>
        </main>
      )}

      {page === 'dashboard' && (
        <main className="dashboard-page">
          <header className="dashboard-header">
            <div className="dashboard-brand">
              <span className="flowly-logo" aria-hidden="true" />
              Flowly
            </div>

            <div className="dashboard-user">
              <span className="user-avatar">
                {username.charAt(0).toUpperCase()}
              </span>
              <span>{username}</span>
              <button type="button" onClick={handleLogout}>Log out</button>
            </div>
          </header>

          <section className="dashboard-content">
            {!selectedProject ? (
              <>
                <div className="dashboard-heading">
                  <div>
                    <p className="dashboard-date">YOUR WORKSPACE</p>
                    <h1>Good morning, {username}</h1>
                    <p className="dashboard-subtitle">
                      Here is an overview of your projects.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="new-project-button"
                    onClick={openNewProjectForm}
                  >
                    + New project
                  </button>
                </div>

                {projectFormOpen && (
                  <div
                    className="modal-backdrop"
                    onClick={closeProjectForm}
                  >
                    <form
                      className="project-form"
                      onSubmit={handleSaveProject}
                      onClick={(event) => event.stopPropagation()}
                    >
                      <h2>{editingProjectId !== null ? 'Edit project' : 'Create new project'}</h2>

                      <label htmlFor="projectName">Project name</label>
                      <input
                        id="projectName"
                        type="text"
                        value={projectName}
                        onChange={(event) => setProjectName(event.target.value)}
                        maxLength={100}
                        placeholder="For example: My school project"
                        required
                      />

                      {projectMessage && (
                        <p className="project-message" role="alert">
                          {projectMessage}
                        </p>
                      )}

                      <div className="project-form-actions">
                        <button type="submit" disabled={savingProject}>
                          {savingProject ? 'Saving...' : 'Save'}
                        </button>

                        <button
                          type="button"
                          className="cancel-button"
                          onClick={closeProjectForm}
                          disabled={savingProject}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                <h2 className="projects-heading">Your projects</h2>

                {projectMessage && !projectFormOpen && (
                  <p className="project-message" role="alert">{projectMessage}</p>
                )}

                {loadingProjects ? (
                  <p className="project-status">Loading projects...</p>
                ) : projects.length === 0 ? (
                  <p className="project-status">
                    You don't have any projects yet. Create your first project!
                  </p>
                ) : (
                  <div className="project-grid">
                    {projects.map((project, index) => {
                      const colors = ['green', 'beige', 'lavender']
                      const color = colors[index % colors.length]

                      return (
                        <article className="project-card" key={project.id}>
                          <div className={`project-visual ${color}`} />
                          <h3># {project.name}</h3>
                          <p>View and organize the tasks in this project.</p>

                          <div className="project-actions">
                            <button type="button" onClick={() => openProject(project)}>
                              Open project
                            </button>

                            <button type="button" onClick={() => openEditProjectForm(project)}>
                              Edit
                            </button>

                            <button type="button" onClick={() => handleDeleteProject(project)}>
                              Delete
                            </button>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="dashboard-heading">
                  <div>
                    <button type="button" className="back-button" onClick={closeProject}>
                      ← Back to projects
                    </button>

                    <p className="dashboard-date">PROJECT</p>
                    <h1>{selectedProject.name}</h1>

                    <p className="dashboard-subtitle">
                      Manage the tasks in this project.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="new-project-button"
                    onClick={openNewTaskForm}
                  >
                    + New task
                  </button>
                </div>

                {taskFormOpen && (
                  <div
                    className="modal-backdrop"
                    onClick={closeTaskForm}
                  >
                    <form
                      className="project-form task-form"
                      onSubmit={handleSaveTask}
                      onClick={(event) => event.stopPropagation()}
                    >
                      <h2>{editingTaskId !== null ? 'Edit task' : 'Create new task'}</h2>

                      <label htmlFor="taskTitle">Task title</label>
                      <input
                        id="taskTitle"
                        type="text"
                        value={taskTitle}
                        onChange={(event) => setTaskTitle(event.target.value)}
                        maxLength={100}
                        placeholder="For example: Prepare presentation"
                        required
                      />

                      <label htmlFor="taskDescription">Description</label>
                      <textarea
                        id="taskDescription"
                        value={taskDescription}
                        onChange={(event) => setTaskDescription(event.target.value)}
                        maxLength={300}
                        placeholder="Describe this task (optional)"
                        rows={3}
                      />

                      <label htmlFor="taskStatus">Status</label>
                      <select
                        id="taskStatus"
                        value={taskStatus}
                        onChange={(event) => setTaskStatus(event.target.value)}
                      >
                        {taskStatuses.map((status) => (
                          <option key={status.value} value={status.value}>
                            {status.label}
                          </option>
                        ))}
                      </select>

                      {taskMessage && (
                        <p className="project-message" role="alert">
                          {taskMessage}
                        </p>
                      )}

                      <div className="project-form-actions">
                        <button type="submit" disabled={savingTask}>
                          {savingTask ? 'Saving...' : 'Save task'}
                        </button>

                        <button
                          type="button"
                          className="cancel-button"
                          onClick={closeTaskForm}
                          disabled={savingTask}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                <h2 className="projects-heading">Tasks</h2>

                {taskMessage && !taskFormOpen && (
                  <p className="project-message" role="alert">{taskMessage}</p>
                )}

                {loadingTasks ? (
                  <p className="project-status">Loading tasks...</p>
                ) : (
                  <div className="task-board">
                    {taskStatuses.map((status) => {
                      const tasksInColumn = tasks.filter(
                        (task) => task.status === status.value,
                      )

                      return (
                        <section className="task-column" key={status.value}>
                          <div className="task-column-header">
                            <h3>{status.label}</h3>
                            <span className="task-column-count">
                              {tasksInColumn.length}
                            </span>
                          </div>

                          <div
                            className="task-column-content"
                            onDragOver={(event) => {
                              event.preventDefault()
                              event.dataTransfer.dropEffect = 'move'
                            }}
                            onDrop={(event) => handleDrop(event, status.value)}
                          >
                            {tasksInColumn.length === 0 ? (
                              <p className="task-column-empty">No tasks yet.</p>
                            ) : (
                              tasksInColumn.map((task) => (
                                <article
                                  className={`task-card ${
                                    draggedTaskId === task.id
                                      ? 'task-card-dragging'
                                      : ''
                                  }`}
                                  key={task.id}
                                  draggable={true}
                                  onDragStart={(event) =>
                                    handleDragStart(event, task)
                                  }
                                  onDragEnd={handleDragEnd}
                                  onClick={() => openTaskDetails(task)}
                                  onKeyDown={(event) => {
                                    if (event.target !== event.currentTarget) return

                                    if (event.key === 'Enter' || event.key === ' ') {
                                      event.preventDefault()
                                      openTaskDetails(task)
                                    }
                                  }}
                                  role="button"
                                  tabIndex={0}
                                  aria-label={`View details for ${task.title}`}
                                >
                                  <h3>{task.title}</h3>
                                  <p>{task.description || 'No description provided.'}</p>

                                  {task.totalSubtasks > 0 && (
                                    <div className="task-card-progress">
                                      <div className="task-card-progress-info">
                                        <span>Progress</span>
                                        <strong>{task.progressPercentage}%</strong>
                                      </div>

                                      <div className="subtask-progress-track">
                                        <div
                                          className="subtask-progress-fill"
                                          style={{
                                            width: `${task.progressPercentage}%`,
                                          }}
                                        />
                                      </div>
                                    </div>
                                  )}

                                  <label htmlFor={`status-${task.id}`}>Status</label>

                                  <select
                                    id={`status-${task.id}`}
                                    value={task.status}
                                    onClick={(event) => event.stopPropagation()}
                                    onChange={(event) =>
                                      handleUpdateTaskStatus(task, event.target.value)
                                    }
                                  >
                                    {taskStatuses.map((taskStatusOption) => (
                                      <option
                                        key={taskStatusOption.value}
                                        value={taskStatusOption.value}
                                      >
                                        {taskStatusOption.label}
                                      </option>
                                    ))}
                                  </select>

                                  <div className="project-actions">
                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation()
                                        openEditTaskForm(task)
                                      }}
                                    >
                                      Edit
                                    </button>

                                    <button
                                      type="button"
                                      onClick={(event) => {
                                        event.stopPropagation()
                                        handleDeleteTask(task)
                                      }}
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </article>
                              ))
                            )}
                          </div>
                        </section>
                      )
                    })}
                  </div>
                )}

                {/* Task details modal */}
                {selectedTask && (
                  <div
                    className="modal-backdrop"
                    onClick={closeTaskDetails}
                  >
                    <div
                      className="project-form task-details-modal"
                      role="dialog"
                      aria-modal="true"
                      aria-labelledby="task-details-title"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <h2 id="task-details-title">Task details</h2>

                      <h3>{selectedTask.title}</h3>

                      <p>
                        {selectedTask.description || 'No description provided.'}
                      </p>

                      <div className="task-details-status">
                        <strong>Status:</strong>{' '}
                        {taskStatuses.find(
                          (status) => status.value === selectedTask.status,
                        )?.label || selectedTask.status}
                      </div>

                      {/* Subtasks */}
                      <div className="subtasks-section">
                        <h3>Checklist</h3>

                        {loadingSubtasks ? (
                          <p>Loading subtasks...</p>
                        ) : (
                          <>
                            {subtasks.length > 0 && (
                              <div className="subtask-progress">
                                <div className="subtask-progress-info">
                                  <span>Progress</span>
                                  <strong>
                                    {selectedTask.progressPercentage ?? 0}%
                                  </strong>
                                </div>

                                <div className="subtask-progress-track">
                                  <div
                                    className="subtask-progress-fill"
                                    style={{
                                      width: `${selectedTask.progressPercentage ?? 0}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            )}

                            {subtasks.length === 0 ? (
                              <p>No subtasks yet.</p>
                            ) : (
                              <ul className="subtask-list">
                              {subtasks.map((subtask) => (
                                <li key={subtask.id}>
                                  {editingSubtaskId === subtask.id ? (
                                    <form
                                      className="subtask-form"
                                      onSubmit={(event) => {
                                        event.preventDefault()
                                        handleSaveSubtask(subtask)
                                      }}
                                    >
                                      <input
                                        type="text"
                                        value={editingSubtaskTitle}
                                        onChange={(event) =>
                                          setEditingSubtaskTitle(event.target.value)
                                        }
                                        maxLength={100}
                                        aria-label="Edit subtask title"
                                      />

                                      <button type="submit" disabled={savingSubtask}>
                                        {savingSubtask ? 'Saving...' : 'Save'}
                                      </button>

                                      <button
                                        type="button"
                                        className="cancel-button"
                                        onClick={() => {
                                          setEditingSubtaskId(null)
                                          setEditingSubtaskTitle('')
                                          setSubtaskMessage('')
                                        }}
                                      >
                                        Cancel
                                      </button>
                                    </form>
                                  ) : (
                                    <>
                                      <label className="subtask-item">
                                        <input
                                          type="checkbox"
                                          checked={subtask.isCompleted}
                                          onChange={() => handleToggleSubtask(subtask)}
                                        />

                                        <span
                                          className={
                                            subtask.isCompleted ? 'subtask-completed' : ''
                                          }
                                        >
                                          {subtask.title}
                                        </span>
                                      </label>

                                      <div>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingSubtaskId(subtask.id)
                                            setEditingSubtaskTitle(subtask.title)
                                            setSubtaskMessage('')
                                          }}
                                        >
                                          Edit
                                        </button>

                                        <button
                                          type="button"
                                          className="subtask-delete-button"
                                          onClick={() => handleDeleteSubtask(subtask)}
                                        >
                                          Delete
                                        </button>
                                      </div>
                                    </>
                                  )}
                                </li>
                              ))}
                            </ul>
                            )}

                            <form
                              className="subtask-form"
                              onSubmit={handleAddSubtask}
                            >
                              <input
                                type="text"
                                value={newSubtaskTitle}
                                onChange={(event) =>
                                  setNewSubtaskTitle(event.target.value)
                                }
                                placeholder="Enter a subtask..."
                                maxLength={100}
                              />

                              <button
                                type="submit"
                                disabled={savingSubtask}
                              >
                                {savingSubtask ? 'Adding...' : 'Add subtask'}
                              </button>
                            </form>
                          </>
                        )}

                        {subtaskMessage && (
                          <p className="form-message">{subtaskMessage}</p>
                        )}
                      </div>

                      <div className="project-form-actions">
                        <button
                          type="button"
                          onClick={() => {
                            closeTaskDetails()
                            openEditTaskForm(selectedTask)
                          }}
                        >
                          Edit task
                        </button>

                        <button
                          type="button"
                          className="cancel-button"
                          onClick={closeTaskDetails}
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </main>
      )}
    </div>
  )
}

export default App
