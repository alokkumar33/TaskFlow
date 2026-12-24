
import Task from '../models/Task.js'

/**
 * POST /api/tasks
 * Create a new task.
 */
export const createTask = async (req, res, next) => {
  try {
    const {
      title,
      description,
      priority,
      dueDate,
      reminderAt,
    } = req.body

    // Validate task title
    if (typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        message: 'Task title is required',
      })
    }

    // Validate priority
    const allowedPriorities = ['Low', 'Medium', 'High']

    if (priority && !allowedPriorities.includes(priority)) {
      return res.status(400).json({
        message: 'Invalid priority value',
      })
    }

    // Validate reminder date and time
    let validReminderAt = null

    if (reminderAt) {
      const reminderDate = new Date(reminderAt)

      if (Number.isNaN(reminderDate.getTime())) {
        return res.status(400).json({
          message: 'Invalid reminder date and time',
        })
      }

      if (reminderDate <= new Date()) {
        return res.status(400).json({
          message: 'Reminder must be set to a future date and time',
        })
      }

      validReminderAt = reminderDate
    }

    // Create a new task document
    const task = new Task({
      title: title.trim(),

      description: typeof description === 'string'
        ? description.trim()
        : '',

      priority: priority || 'Medium',

      status: 'Pending',

      dueDate: dueDate || null,

      reminderAt: validReminderAt,
    })

    // Save task to MongoDB
    const savedTask = await task.save()

    res.status(201).json({
      message: 'Task created successfully',
      task: savedTask,
    })

  } catch (error) {
    next(error)
  }
}
