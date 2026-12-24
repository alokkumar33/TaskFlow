
import mongoose from 'mongoose';
import Task from '../models/Task.js';

/**
 * DELETE /api/tasks/:id
 * Delete a task by its MongoDB ObjectId.
 */
export const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: 'Invalid task ID',
      });
    }

    // Find and delete the task
    const deletedTask = await Task.findByIdAndDelete(id);

    // Check whether the task exists
    if (!deletedTask) {
      return res.status(404).json({
        message: 'Task not found',
      });
    }

    // Send success response
    res.status(200).json({
      message: 'Task deleted successfully',
      task: deletedTask,
    });
  } catch (error) {
    next(error);
  }
};