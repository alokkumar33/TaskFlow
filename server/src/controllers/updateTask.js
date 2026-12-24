
import mongoose from 'mongoose'
import Task from '../models/Task.js'

/**
 * PUT /api/tasks/:id
 * Update an existing task.
 */
export const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params

    // Validate MongoDB ObjectId
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: 'Invalid task ID',
      })
    }

    // Find the existing task
    const task = await Task.findById(id)

    if (!task) {
      return res.status(404).json({
        message: 'Task not found',
      })
    }

    // Only allow these fields to be updated
    const allowedFields = [
      'title',
      'description',
      'priority',
      'status',
      'dueDate',
      'reminderAt',
    ]

    // Validate task title
    if (
      req.body.title !== undefined &&
      (typeof req.body.title !== 'string' || !req.body.title.trim())
    ) {
      return res.status(400).json({
        message: 'Task title is required',
      })
    }

    // Validate priority
    const allowedPriorities = ['Low', 'Medium', 'High']

    if (
      req.body.priority !== undefined &&
      !allowedPriorities.includes(req.body.priority)
    ) {
      return res.status(400).json({
        message: 'Invalid priority value',
      })
    }

    // Validate status
    const allowedStatuses = ['Pending', 'In Progress', 'Completed']

    if (
      req.body.status !== undefined &&
      !allowedStatuses.includes(req.body.status)
    ) {
      return res.status(400).json({
        message: 'Invalid status value',
      })
    }

    // Validate custom reminder date and time
    if (req.body.reminderAt !== undefined) {
      if (req.body.reminderAt === null || req.body.reminderAt === '') {
        task.reminderAt = null
      } else {
        const reminderDate = new Date(req.body.reminderAt)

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

        task.reminderAt = reminderDate
      }
    }

    // Update other permitted fields
    allowedFields
      .filter(field => field !== 'reminderAt')
      .forEach(field => {
        if (req.body[field] !== undefined) {
          task[field] = req.body[field]
        }
      })

    // Trim text fields
    if (req.body.title !== undefined) {
      task.title = req.body.title.trim()
    }

    if (req.body.description !== undefined) {
      task.description = typeof req.body.description === 'string'
        ? req.body.description.trim()
        : ''
    }

    // Save updated task with Mongoose validation
    const updatedTask = await task.save()

    res.status(200).json({
      message: 'Task updated successfully',
      task: updatedTask,
    })

  } catch (error) {
    next(error)
  }
}
