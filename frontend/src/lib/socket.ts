import { io } from 'socket.io-client'
import type { Socket } from 'socket.io-client'
import { SOCKET_URL } from '@/lib/constants'

let roomSocket: Socket | null = null
let mainSocket: Socket | null = null

/** Socket connected to the authenticated global namespace `/` (notifications, presence). */
export function getMainSocket(token: string | null): Socket | null {
  if (!token) return null
  if (mainSocket && mainSocket.connected) return mainSocket
  mainSocket?.disconnect()
  mainSocket = io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
    autoConnect: true,
  })
  return mainSocket
}

/** Socket connected to the `/rooms` namespace for live multiplayer play. */
export function getRoomSocket(token: string | null): Socket | null {
  if (!token) return null
  if (roomSocket && roomSocket.connected) return roomSocket
  roomSocket?.disconnect()
  roomSocket = io(`${SOCKET_URL}/rooms`, {
    auth: { token },
    transports: ['websocket', 'polling'],
    autoConnect: true,
  })
  return roomSocket
}

export function disconnectRoomSocket(): void {
  roomSocket?.disconnect()
  roomSocket = null
}

export function disconnectMainSocket(): void {
  mainSocket?.disconnect()
  mainSocket = null
}
