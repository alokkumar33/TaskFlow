
const API_URL = 'http://localhost:3000/api/notifications'

// Convert VAPID public key into Uint8Array
function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat(
    (4 - (base64String.length % 4)) % 4
  )

  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/')

  const rawData = window.atob(base64)

  return Uint8Array.from(
    [...rawData].map(char => char.charCodeAt(0))
  )
}

// Register service worker
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    throw new Error('Service workers are not supported')
  }

  return await navigator.serviceWorker.register('/sw.js')
}

// Subscribe browser to push notifications
export async function subscribeToPush() {
  const permission = await Notification.requestPermission()

  if (permission !== 'granted') {
    throw new Error('Notification permission was not granted')
  }

  const registration =
    await navigator.serviceWorker.ready

  const keyResponse = await fetch(`${API_URL}/public-key`)

  if (!keyResponse.ok) {
    throw new Error('Could not fetch VAPID public key')
  }

  const { publicKey } = await keyResponse.json()

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(publicKey),
  })

  const response = await fetch(`${API_URL}/subscribe`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(subscription),
  })

  if (!response.ok) {
    throw new Error('Could not save notification subscription')
  }

  return await response.json()
}
