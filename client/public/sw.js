
// Handle incoming push notifications
self.addEventListener('push', event => {
  let data = {
    title: 'TaskFlow Reminder',
    body: 'You have an upcoming task!',
    url: '/',
  }

  if (event.data) {
    data = {
      ...data,
      ...event.data.json(),
    }
  }

  const options = {
    body: data.body,
    icon: '/vite.svg',
    badge: '/vite.svg',
    data: {
      url: data.url || '/',
    },
    vibrate: [200, 100, 200],
  }

  event.waitUntil(
    self.registration.showNotification(
      data.title,
      options
    )
  )
})

// Handle notification click
self.addEventListener('notificationclick', event => {
  event.notification.close()

  const url = event.notification.data?.url || '/'

  event.waitUntil(
    clients.matchAll({
      type: 'window',
      includeUncontrolled: true,
    }).then(windowClients => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.navigate(url)
          return client.focus()
        }
      }

      return clients.openWindow(url)
    })
  )
})
