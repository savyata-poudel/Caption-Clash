import { Server } from 'socket.io';

let ioInstance: Server | null = null;

export function setIO(io: Server): void {
  ioInstance = io;
}

export function getIO(): Server | null {
  return ioInstance;
}

export function userRoom(userId: string): string {
  return `user:${userId}`;
}

/** userId -> set of live socket ids (a user may have multiple tabs/devices open). */
const onlineUsers = new Map<string, Set<string>>();

export function markOnline(userId: string, socketId: string): void {
  const set = onlineUsers.get(userId) ?? new Set<string>();
  set.add(socketId);
  onlineUsers.set(userId, set);
}

export function markOffline(userId: string, socketId: string): void {
  const set = onlineUsers.get(userId);
  if (!set) return;
  set.delete(socketId);
  if (set.size === 0) onlineUsers.delete(userId);
}

export function isOnline(userId: string): boolean {
  return onlineUsers.has(userId);
}

export function getOnlineUserIds(): string[] {
  return Array.from(onlineUsers.keys());
}
