
import Task from '../models/Task.js';

/**
 * GET /api/tasks
 * Retrieve tasks with optional search and status filtering.
 */
export const getTasks = async (req, res, next) => {
  try {
    const { search = '', filter = 'All' } = req.query;

    // Validate the status filter
    const allowedStatuses = ['All', 'Pending', 'In Progress', 'Completed'];

    if (!allowedStatuses.includes(filter)) {
      return res.status(400).json({
        message: 'Invalid task status filter',
      });
    }

    // Build database query conditions
    const conditions = {};

    if (typeof search === 'string' && search.trim()) {
      const safeSearch = search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      conditions.title = { $regex: safeSearch, $options: 'i' };
    }

    if (filter !== 'All') {
      conditions.status = filter;
    }

    // Fetch matching tasks
    const tasks = await Task.find(conditions)
      .sort({ createdAt: -1 })
      .limit(100);

    res.status(200).json({
      tasks,
      total: tasks.length,
      search,
      filter,
    });
  } catch (error) {
    next(error);
  }
};
