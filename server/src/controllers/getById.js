
import mongoose from 'mongoose';
import Task from '../models/Task.js';

/**
 * GET /api/tasks/:id
 * Retrieve a single task by ID.
 */
export const getById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: 'Invalid task ID',
      });
    }

    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        message: 'Task not found',
      });
    }

    res.status(200).json({ task });
  } catch (error) {
    next(error);
  }
};
