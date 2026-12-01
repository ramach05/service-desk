import { io, type Socket } from 'socket.io-client';
import type { RealtimeEventName } from '@service-desk/shared';

export type RealtimeStatus = 'idle' | 'connecting' | 'connected' | 'disconnected';

type StatusListener = (status: RealtimeStatus) => void;

let socket: Socket | null = null;
let status: RealtimeStatus = 'idle';
const statusListeners = new Set<StatusListener>();

function publishStatus(next: RealtimeStatus): void {
  status = next;
  statusListeners.forEach((listener) => listener(next));
}

/** Opens the single shared socket against the api origin, authenticated with the access token. */
export function connectRealtime(origin: string, token: string): void {
  disconnectRealtime();
  publishStatus('connecting');
  socket = io(origin, {
    auth: { token },
    transports: ['websocket'],
    reconnectionAttempts: 5,
  });
  socket.on('connect', () => publishStatus('connected'));
  socket.on('disconnect', () => publishStatus('disconnected'));
  socket.on('connect_error', () => publishStatus('disconnected'));
}

export function disconnectRealtime(): void {
  socket?.removeAllListeners();
  socket?.close();
  socket = null;
  publishStatus('idle');
}

export function currentRealtimeStatus(): RealtimeStatus {
  return status;
}

export function onRealtimeStatus(listener: StatusListener): () => void {
  statusListeners.add(listener);
  listener(status);
  return () => {
    statusListeners.delete(listener);
  };
}

/** Subscribes to a server event; returns an unsubscribe bound to the live socket. */
export function onRealtimeEvent<TPayload>(name: RealtimeEventName, handler: (payload: TPayload) => void): () => void {
  const listener = handler as (payload: unknown) => void;
  socket?.on(name, listener);
  return () => {
    socket?.off(name, listener);
  };
}
