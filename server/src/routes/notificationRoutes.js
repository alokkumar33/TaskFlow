
import express from 'express'

import {
  getVapidPublicKey,
  subscribeToNotifications,
  sendTestNotification,
} from '../controllers/notificationController.js'

const router = express.Router()

// Get VAPID public key
router.get('/public-key', getVapidPublicKey)

// Subscribe browser to notifications
router.post('/subscribe', subscribeToNotifications)

// Send test notification
router.post('/test', sendTestNotification)

export default router
