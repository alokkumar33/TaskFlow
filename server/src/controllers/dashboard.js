
import Task from '../models/Task.js';

/**
 * GET /api/tasks/dashboard
 * Return task statistics for the dashboard.
 */
export const dashboard = async (req, res, next) => {
  try {
    // Fetch all tasks without applying search or status filters
    const tasks = await Task.find();

    // Calculate task statistics
    const completed = tasks.filter(
      task => task.status === 'Completed'
    ).length;

    const pending = tasks.filter(
      task => task.status === 'Pending'
    ).length;

    const inProgress = tasks.filter(
      task => task.status === 'In Progress'
    ).length;

    // Send dashboard statistics
    res.status(200).json({
      total: tasks.length,
      pending,
      inProgress,
      completed,
    });
  } catch (error) {
    next(error);
  }
};
