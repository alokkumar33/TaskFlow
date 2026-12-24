import express from 'express';
import { getTasks } from '../controllers/getTasks.js';
import { getById } from '../controllers/getById.js';
import { createTask } from '../controllers/createTask.js';
import { updateTask } from '../controllers/updateTask.js';
import { deleteTask } from '../controllers/deleteTask.js';
import { dashboard } from '../controllers/dashboard.js';

const router = express.Router();

/**
 * GET /api/tasks - Get all tasks with search & filter
 * Query params: ?search=string&filter=status (e.g. "All|Pending")
 */
router.get('/', getTasks);

/**
 * GET /api/tasks/dashboard - Dashboard statistics
 */
router.get('/dashboard', dashboard);

/**
 * GET /api/tasks/:id - Get a single task by ID
 */
router.get('/:id', getById);

/**
 * POST /api/tasks - Create a new task
 */
router.post('/', createTask);

/**
 * PUT /api/tasks/:id - Update a task
 */
router.put('/:id', updateTask);

/**
 * DELETE /api/tasks/:id - Delete a task
 */
router.delete('/:id', deleteTask);

export default router;