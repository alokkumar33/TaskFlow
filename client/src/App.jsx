import { useEffect, useState } from 'react'
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

import {
  registerServiceWorker,
  subscribeToPush,
} from './utils/pushNotifications'

const API_URL = 'http://localhost:3000/api/tasks'

const STATUSES = ['Pending', 'In Progress', 'Completed']
const COLORS = ['#F59E0B', '#8B5CF6', '#10B981']

function getTodayDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getDaysDifference(dueDate, todayDate) {
  const due = new Date(`${dueDate}T00:00:00`)
  const today = new Date(`${todayDate}T00:00:00`)

  return Math.round(
    (due - today) / (1000 * 60 * 60 * 24)
  )
}

function formatDateTimeLocal(value) {
  if (!value) return ''

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${year}-${month}-${day}T${hours}:${minutes}`
}

const emptyTask = {
  title: '',
  description: '',
  priority: 'Medium',
  dueDate: '',
  reminderAt: '',
}

function App() {
  const [tasks, setTasks] = useState([])
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    inProgress: 0,
    completed: 0,
  })

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const [view, setView] = useState('Dashboard')
  const [showForm, setShowForm] = useState(false)
  const [editingTaskId, setEditingTaskId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [newTask, setNewTask] = useState(emptyTask)

  const [notificationEnabled, setNotificationEnabled] = useState(
    typeof Notification !== 'undefined' &&
    Notification.permission === 'granted'
  )

  const [notificationMessage, setNotificationMessage] = useState('')
  const [notificationLoading, setNotificationLoading] = useState(false)

  // Register service worker
  useEffect(() => {
    registerServiceWorker().catch(error => {
      console.error('Service Worker registration failed:', error)
    })
  }, [])

  // Enable browser push notifications
  async function enableNotifications() {
    try {
      setNotificationLoading(true)
      setNotificationMessage('')

      await subscribeToPush()

      setNotificationEnabled(true)
      setNotificationMessage('Notifications enabled successfully!')
    } catch (error) {
      console.error('Notification error:', error)
      setNotificationMessage(
        error.message || 'Unable to enable notifications'
      )
    } finally {
      setNotificationLoading(false)
    }
  }

  // Fetch tasks
  async function fetchTasks() {
    try {
      setLoading(true)

      const params = new URLSearchParams({
        search,
        filter: view === 'Kanban' ? 'All' : filter,
      })

      const response = await fetch(`${API_URL}?${params}`)

      if (!response.ok) {
        throw new Error('Failed to fetch tasks')
      }

      const data = await response.json()
      setTasks(data.tasks)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Fetch dashboard statistics
  async function fetchDashboard() {
    try {
      const response = await fetch(`${API_URL}/dashboard`)

      if (!response.ok) {
        throw new Error('Failed to fetch dashboard statistics')
      }

      const data = await response.json()
      setStats(data)
    } catch (err) {
      setError(err.message)
    }
  }

  useEffect(() => {
    fetchTasks()
  }, [search, filter, view])

  useEffect(() => {
    fetchDashboard()
  }, [])

  // Automatic deadline reminders
  useEffect(() => {
    if (
      !notificationEnabled ||
      typeof window === 'undefined' ||
      !('Notification' in window)
    ) {
      return
    }

    if (Notification.permission !== 'granted') return

    function checkDeadlines() {
      const today = getTodayDate()

      tasks.forEach(task => {
        if (!task.dueDate || task.status === 'Completed') return

        const dueDate = task.dueDate.slice(0, 10)
        const daysLeft = getDaysDifference(dueDate, today)

        let title = ''
        let message = ''

        if (daysLeft === 1) {
          title = 'Upcoming Deadline'
          message = `"${task.title}" is due tomorrow.`
        } else if (daysLeft === 0) {
          title = 'Task Due Today'
          message = `"${task.title}" is due today!`
        } else if (daysLeft < 0) {
          title = 'Overdue Task'
          message = `"${task.title}" is overdue. Please complete it.`
        }

        if (!title) return

        const reminderKey =
          `taskflow-${task._id}-${dueDate}-${today}-${title}`

        if (localStorage.getItem(reminderKey)) return

        localStorage.setItem(reminderKey, 'sent')

        new Notification(title, {
          body: message,
          icon: '/vite.svg',
          tag: reminderKey,
        })
      })
    }

    checkDeadlines()

    const intervalId = setInterval(checkDeadlines, 60000)

    return () => clearInterval(intervalId)
  }, [tasks, notificationEnabled])

  // Open create form
  function openCreateForm() {
    setEditingTaskId(null)
    setNewTask(emptyTask)
    setShowForm(true)
  }

  // Open edit form
  function editTask(task) {
    setEditingTaskId(task._id)

    setNewTask({
      title: task.title,
      description: task.description || '',
      priority: task.priority,
      dueDate: task.dueDate
        ? task.dueDate.slice(0, 10)
        : '',
      reminderAt: task.reminderAt
        ? formatDateTimeLocal(task.reminderAt)
        : '',
    })

    setShowForm(true)
  }

  // Create or update task
  async function saveTask(e) {
    e.preventDefault()

    if (!newTask.title.trim()) return

    try {
      const isEditing = Boolean(editingTaskId)

      const response = await fetch(
        isEditing ? `${API_URL}/${editingTaskId}` : API_URL,
        {
          method: isEditing ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            ...newTask,
            dueDate: newTask.dueDate || null,
            reminderAt: newTask.reminderAt
              ? new Date(newTask.reminderAt).toISOString()
              : null,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to save task')
      }

      setNewTask(emptyTask)
      setEditingTaskId(null)
      setShowForm(false)

      await fetchTasks()
      await fetchDashboard()
    } catch (err) {
      setError(err.message)
    }
  }

  // Update task status
  async function changeStatus(id, nextStatus) {
    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: nextStatus,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update status')
      }

      await fetchTasks()
      await fetchDashboard()
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  // Delete task
  async function deleteTask(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this task?'
    )

    if (!confirmed) return

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete task')
      }

      await fetchTasks()
      await fetchDashboard()
    } catch (err) {
      setError(err.message)
    }
  }

  // Close form
  function closeForm() {
    setShowForm(false)
    setEditingTaskId(null)
    setNewTask(emptyTask)
  }
    // Analytics data
  const chartData = [
    { name: 'Pending', value: stats.pending },
    { name: 'In Progress', value: stats.inProgress },
    { name: 'Completed', value: stats.completed },
  ]

  const completion = stats.total
    ? Math.round((stats.completed / stats.total) * 100)
    : 0

  const priorityStyle = {
    High: 'border-red-500/20 bg-red-500/15 text-red-400',
    Medium: 'border-yellow-500/20 bg-yellow-500/15 text-yellow-400',
    Low: 'border-green-500/20 bg-green-500/15 text-green-400',
  }

  const statusStyle = {
    Pending: 'bg-yellow-500/15 text-yellow-400',
    'In Progress': 'bg-purple-500/15 text-purple-400',
    Completed: 'bg-green-500/15 text-green-400',
  }

  const statCards = [
    {
      label: 'Total Tasks',
      value: stats.total,
      icon: '📋',
      color: 'text-blue-400',
    },
    {
      label: 'Pending',
      value: stats.pending,
      icon: '⏳',
      color: 'text-orange-400',
    },
    {
      label: 'In Progress',
      value: stats.inProgress,
      icon: '⚡',
      color: 'text-purple-400',
    },
    {
      label: 'Completed',
      value: stats.completed,
      icon: '✓',
      color: 'text-green-400',
    },
  ]

  // Compact task card
  function TaskCard({ task, compact = false }) {
    return (
      <article className="group rounded-xl border border-slate-700/70 bg-gradient-to-r from-[#101a2b] to-[#0c1424] px-4 py-3 transition duration-200 hover:border-indigo-400/40 hover:shadow-lg hover:shadow-indigo-950/20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

          {/* Task information */}
          <div className="min-w-0 flex-1">

            <div className="flex flex-wrap items-center gap-2">
              <h4 className="truncate font-semibold text-white">
                {task.title}
              </h4>

              <span
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                  priorityStyle[task.priority] || ''
                }`}
              >
                {task.priority}
              </span>

              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                  statusStyle[task.status] || ''
                }`}
              >
                {task.status}
              </span>
            </div>

            {task.description && (
              <p className="mt-1 truncate text-xs text-slate-400">
                {task.description}
              </p>
            )}

            {(task.dueDate || task.reminderAt) && (
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">

                {task.dueDate && (
                  <span>
                    <span className="mr-1 text-slate-500">Due</span>
                    {task.dueDate.slice(0, 10)}
                  </span>
                )}

                {task.reminderAt && (
                  <span className="text-indigo-300">
                    <span className="mr-1">🔔</span>
                    {new Date(task.reminderAt).toLocaleString()}
                  </span>
                )}

              </div>
            )}

          </div>

          {/* Task actions */}
          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">

            <button
              type="button"
              onClick={() => editTask(task)}
              className="rounded-lg border border-slate-600/80 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-700"
            >
              Edit
            </button>

            {!compact && (
              <button
                type="button"
                onClick={() =>
                  changeStatus(
                    task._id,
                    task.status === 'Pending'
                      ? 'In Progress'
                      : task.status === 'In Progress'
                        ? 'Completed'
                        : 'Pending'
                  )
                }
                className="rounded-lg border border-indigo-400/25 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-300 transition hover:bg-indigo-500/20"
              >
                Update Status
              </button>
            )}

            <button
              type="button"
              onClick={() => deleteTask(task._id)}
              className="rounded-lg border border-rose-400/20 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
            >
              Delete
            </button>

            {compact && (
              <select
                aria-label={`Change status for ${task.title}`}
                value={task.status}
                onChange={e => changeStatus(task._id, e.target.value)}
                className="max-w-full rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 outline-none transition focus:border-indigo-400"
              >
                {STATUSES.map(status => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            )}

          </div>
        </div>
      </article>
    )
  }

  return (
    <div className="min-h-screen bg-[#080d18] text-slate-100 md:flex">

      {/* Sidebar */}
      <aside className="w-full shrink-0 border-b border-slate-800/80 bg-[#0d1525] p-5 md:sticky md:top-0 md:h-screen md:w-60 md:border-b-0 md:border-r md:px-5 md:py-7">

        <h1 className="mb-10 text-2xl font-bold">
          <span className="text-blue-400">Task</span>Flow
        </h1>

        <p className="mb-3 text-xs uppercase tracking-widest text-gray-500">
          Workspace
        </p>

        <div className="space-y-2">
          {['Dashboard', 'Kanban'].map(item => (
            <button
              type="button"
              key={item}
              onClick={() => setView(item)}
              className={`w-full rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                view === item
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              }`}
            >
              {item === 'Dashboard' ? '▦ ' : '▤ '}
              {item}
            </button>
          ))}
        </div>

        <p className="mt-8 text-sm text-gray-500">
          Stay organized. Stay productive.
        </p>

        <div className="mt-10 hidden rounded-xl border border-gray-700 bg-gray-800/50 p-4 md:block">
          <p className="text-sm font-semibold">Your productivity</p>

          <p className="mt-2 text-2xl font-bold text-blue-400">
            {completion}%
          </p>

          <p className="mt-1 text-xs text-gray-500">
            Tasks completed
          </p>
        </div>

      </aside>

      {/* Main */}
      <main className="min-w-0 flex-1 px-5 py-6 md:px-8 md:py-8 xl:px-10">

        {/* Header */}
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4">

          <div>
            <p className="mb-2 text-sm text-blue-400">
              WORKSPACE / {view.toUpperCase()}
            </p>

            <h2 className="text-3xl font-bold text-white">
              {view}
            </h2>

            <p className="mt-2 text-sm text-gray-400">
              {view === 'Dashboard'
                ? 'Manage your tasks and track your productivity.'
                : 'Organize your tasks visually by their status.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">

            {/* Notification button */}
            <button
              type="button"
              onClick={enableNotifications}
              disabled={notificationLoading || notificationEnabled}
              className="rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-sm font-semibold text-violet-200 transition hover:bg-violet-500/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {notificationLoading
                ? 'Enabling...'
                : notificationEnabled
                  ? '✓ Notifications Enabled'
                  : '🔔 Enable Notifications'}
            </button>

            {/* Add task button */}
            <button
              type="button"
              onClick={openCreateForm}
              className="rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-400"
            >
              + Add New Task
            </button>

          </div>
        </header>

        {/* Notification feedback */}
        {notificationMessage && (
          <div className="mb-6 rounded-lg border border-purple-500/30 bg-purple-500/10 p-4 text-sm text-purple-300">
            {notificationMessage}
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-400">
            {error}
          </div>
        )}

        {/* Statistics */}
        <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          {statCards.map(item => (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-[#151f32] to-[#111827] p-5 shadow-sm transition hover:border-indigo-400/40"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-400">
                  {item.label}
                </p>

                <span className="text-xl">
                  {item.icon}
                </span>
              </div>

              <h3 className={`mt-4 text-2xl font-bold tracking-tight ${item.color}`}>
                {item.value}
              </h3>
            </div>
          ))}

        </section>

        {/* Dashboard view */}
        {view === 'Dashboard' && (
          <>
            {/* Progress and Analytics */}
            <div className="mb-7 grid gap-5 lg:grid-cols-3">

              {/* Overall Progress */}
              <section className="rounded-2xl border border-slate-700/60 bg-gradient-to-br from-[#172238] to-[#111827] p-6 lg:col-span-1">

                <div>
                  <h3 className="text-base font-semibold text-white">
                    Overall Progress
                  </h3>

                  <p className="mt-1 text-sm text-slate-400">
                    Your task completion rate
                  </p>
                </div>

                <div className="mt-7 flex justify-center">
                  <div
                    className="flex h-36 w-36 items-center justify-center rounded-full"
                    style={{
                      background: `conic-gradient(#818cf8 ${completion}%, #293449 ${completion}% 100%)`,
                    }}
                  >
                    <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-[#111827]">
                      <span className="text-3xl font-bold text-white">
                        {completion}%
                      </span>

                      <span className="mt-1 text-xs text-slate-400">
                        Completed
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-700/70 pt-4 text-sm">
                  <span className="text-slate-400">
                    Tasks completed
                  </span>

                  <span className="font-semibold text-white">
                    {stats.completed} / {stats.total}
                  </span>
                </div>

              </section>

              {/* Task Analytics */}
              <section className="rounded-2xl border border-slate-700/60 bg-[#111827] p-6 lg:col-span-2">

                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-white">
                      Task Analytics
                    </h3>

                    <p className="mt-1 text-sm text-slate-400">
                      A breakdown of your current workload
                    </p>
                  </div>

                  <span className="rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-xs text-slate-300">
                    {stats.total} total tasks
                  </span>
                </div>

                {stats.total === 0 ? (
                  <div className="flex h-56 items-center justify-center text-sm text-slate-400">
                    Add tasks to see your analytics.
                  </div>
                ) : (
                  <div className="h-60 w-full">

                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>

                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="48%"
                          innerRadius={62}
                          outerRadius={91}
                          paddingAngle={5}
                          dataKey="value"
                          nameKey="name"
                        >
                          {chartData.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={COLORS[index]}
                            />
                          ))}
                        </Pie>

                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#172033',
                            border: '1px solid #334155',
                            borderRadius: '12px',
                            color: '#fff',
                          }}
                        />

                        <Legend
                          verticalAlign="bottom"
                          formatter={value => (
                            <span style={{ color: '#cbd5e1', fontSize: '12px' }}>
                              {value}
                            </span>
                          )}
                        />

                      </PieChart>
                    </ResponsiveContainer>

                  </div>
                )}

              </section>
            </div>

            {/* Task list */}
            <section className="rounded-2xl border border-slate-700/60 bg-[#111827] p-5 shadow-sm md:p-6">

              <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

                <div>
                  <h3 className="text-xl font-bold text-white">
                    My Tasks
                  </h3>

                  <p className="mt-1 text-sm text-gray-400">
                    Manage all your activities in one place.
                  </p>
                </div>

                <input
                  type="search"
                  placeholder="Search tasks..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full rounded-lg border border-gray-700 bg-[#0b1120] px-4 py-2 text-white outline-none placeholder:text-gray-500 focus:border-blue-500 sm:w-64"
                />

              </div>

              <div className="mb-6 flex flex-wrap gap-2">

                {['All', ...STATUSES].map(item => (
                  <button
                    type="button"
                    key={item}
                    onClick={() => setFilter(item)}
                    className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                      filter === item
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-white'
                    }`}
                  >
                    {item}
                  </button>
                ))}

              </div>

              <div className="space-y-4">

                {loading ? (
                  <p className="py-10 text-center text-gray-400">
                    Loading tasks...
                  </p>
                ) : tasks.length === 0 ? (
                  <p className="py-10 text-center text-gray-400">
                    No tasks found. Try adding a new task.
                  </p>
                ) : (
                  tasks.map(task => (
                    <TaskCard key={task._id} task={task} />
                  ))
                )}

              </div>

            </section>

          </>
        )}

        {/* Kanban view */}
        {view === 'Kanban' && (
          <section>

            <div className="mb-5 flex flex-wrap items-center justify-between gap-4">

              <div>
                <h3 className="text-xl font-bold text-white">
                  Kanban Board
                </h3>

                <p className="mt-1 text-sm text-gray-400">
                  Move tasks between columns using the status selector.
                </p>
              </div>

              <input
                type="search"
                placeholder="Search tasks..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full rounded-lg border border-gray-700 bg-[#111827] px-4 py-2 text-white outline-none placeholder:text-gray-500 focus:border-blue-500 sm:w-64"
              />

            </div>

            {loading ? (
              <p className="py-10 text-center text-gray-400">
                Loading tasks...
              </p>
            ) : (
              <div className="grid items-start gap-5 xl:grid-cols-3">

                {STATUSES.map((status, index) => {
                  const columnTasks = tasks.filter(
                    task =>
                      task.status === status &&
                      task.title.toLowerCase().includes(search.toLowerCase())
                  )

                  return (
                    <div
                      key={status}
                      className="min-w-0 rounded-2xl border border-slate-700/70 bg-[#111827] p-4"
                    >

                      <div className="mb-5 flex items-center justify-between">

                        <div className="flex items-center gap-2">
                          <span
                            className={`h-3 w-3 rounded-full ${
                              index === 0
                                ? 'bg-yellow-400'
                                : index === 1
                                  ? 'bg-purple-400'
                                  : 'bg-green-400'
                            }`}
                          />

                          <h3 className="font-bold text-white">
                            {status}
                          </h3>
                        </div>

                        <span className="rounded-full bg-gray-800 px-3 py-1 text-xs text-gray-300">
                          {columnTasks.length}
                        </span>

                      </div>

                      <div className="space-y-4">

                        {columnTasks.length === 0 ? (
                          <div className="rounded-lg border border-dashed border-gray-700 p-6 text-center text-sm text-gray-500">
                            No tasks here
                          </div>
                        ) : (
                          columnTasks.map(task => (
                            <TaskCard
                              key={task._id}
                              task={task}
                              compact
                            />
                          ))
                        )}

                      </div>

                    </div>
                  )
                })}

              </div>
            )}

          </section>
        )}

        {/* Create/Edit form */}
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4">

            <form
              onSubmit={saveTask}
              className="my-auto w-full max-w-lg rounded-xl border border-gray-700 bg-[#111827] p-6 shadow-2xl"
            >

              <h3 className="mb-5 text-xl font-bold text-white">
                {editingTaskId ? 'Edit Task' : 'Create New Task'}
              </h3>

              <input
                type="text"
                className="mb-4 w-full rounded-lg border border-gray-700 bg-[#0b1120] p-3 text-white outline-none placeholder:text-gray-500 focus:border-blue-500"
                placeholder="Task title"
                value={newTask.title}
                onChange={e =>
                  setNewTask({ ...newTask, title: e.target.value })
                }
                required
              />

              <textarea
                className="mb-4 w-full rounded-lg border border-gray-700 bg-[#0b1120] p-3 text-white outline-none placeholder:text-gray-500 focus:border-blue-500"
                placeholder="Task description"
                rows="3"
                value={newTask.description}
                onChange={e =>
                  setNewTask({ ...newTask, description: e.target.value })
                }
              />

              <div className="mb-4 grid gap-4 sm:grid-cols-2">

                <select
                  className="rounded-lg border border-gray-700 bg-[#0b1120] p-3 text-white"
                  value={newTask.priority}
                  onChange={e =>
                    setNewTask({ ...newTask, priority: e.target.value })
                  }
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>

                <input
                  type="date"
                  className="rounded-lg border border-gray-700 bg-[#0b1120] p-3 text-white"
                  value={newTask.dueDate}
                  onChange={e =>
                    setNewTask({ ...newTask, dueDate: e.target.value })
                  }
                />

              </div>

              {/* Custom reminder date and time */}
              <label className="mb-2 block text-sm font-medium text-gray-300">
                Custom reminder date and time (optional)
              </label>

              <input
                type="datetime-local"
                min={formatDateTimeLocal(new Date())}
                className="mb-2 w-full rounded-lg border border-gray-700 bg-[#0b1120] p-3 text-white [color-scheme:dark]"
                value={newTask.reminderAt}
                onChange={e =>
                  setNewTask({ ...newTask, reminderAt: e.target.value })
                }
              />

              <p className="mb-5 text-xs text-gray-500">
                TaskFlow will send a browser notification at the selected time.
                Enable notifications first. Leave this empty if you do not need
                a custom reminder.
              </p>

              <div className="flex flex-wrap gap-3">

                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700"
                >
                  {editingTaskId ? 'Update Task' : 'Save Task'}
                </button>

                <button
                  type="button"
                  onClick={closeForm}
                  className="rounded-lg bg-gray-700 px-5 py-2 text-gray-200 hover:bg-gray-600"
                >
                  Cancel
                </button>

              </div>

            </form>

          </div>
        )}

        {/* Footer */}
        <footer className="mt-8 text-center text-sm text-gray-500">
          TaskFlow – Student Task Management System
        </footer>

      </main>
    </div>
  )
}

export default App