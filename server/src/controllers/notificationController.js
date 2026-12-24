
import webpush from '../config/webPush.js'
import PushSubscription from '../models/PushSubscription.js'

// Get VAPID public key
export const getVapidPublicKey = (req, res) => {
  res.status(200).json({
    publicKey: process.env.VAPID_PUBLIC_KEY,
  })
}

// Save browser subscription
export const subscribeToNotifications = async (req, res, next) => {
  try {
    const subscription = req.body

    if (
      !subscription?.endpoint ||
      !subscription?.keys?.p256dh ||
      !subscription?.keys?.auth
    ) {
      return res.status(400).json({
        message: 'Invalid push subscription',
      })
    }

    await PushSubscription.findOneAndUpdate(
      { endpoint: subscription.endpoint },
      {
        endpoint: subscription.endpoint,
        keys: subscription.keys,
      },
      {
        upsert: true,
        new: true,
        runValidators: true,
      }
    )

    res.status(201).json({
      message: 'Notification subscription saved successfully',
    })
  } catch (error) {
    next(error)
  }
}

// Send test notification
export const sendTestNotification = async (req, res, next) => {
  try {
    const subscriptions = await PushSubscription.find()

    if (!subscriptions.length) {
      return res.status(404).json({
        message: 'No notification subscriptions found',
      })
    }

    const payload = JSON.stringify({
      title: 'TaskFlow Notification',
      body: 'Great! Your browser notifications are working.',
      url: '/',
    })

    const results = await Promise.allSettled(
      subscriptions.map(subscription =>
        webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: subscription.keys,
          },
          payload
        )
      )
    )

    const successful = results.filter(
      result => result.status === 'fulfilled'
    ).length

    res.status(200).json({
      message: 'Test notification sent',
      successful,
      total: subscriptions.length,
    })
  } catch (error) {
    next(error)
  }
}
