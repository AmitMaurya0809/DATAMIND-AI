import { useEffect, useRef } from 'react';
import { io }                from 'socket.io-client';
import useStore              from '../store/useStore';

const BACKEND = import.meta.env.VITE_API_URL || '';

let globalSocket = null;  // singleton — prevents duplicate connections

export default function useSocket() {
  const { sessionId, setProgress } = useStore();
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    // Reuse existing socket if already connected
    if (globalSocket?.connected) {
      globalSocket.emit('join-session', sessionId);
      return;
    }

    // Create new socket
    globalSocket = io(BACKEND || window.location.origin, {
      transports:           ['polling', 'websocket'],  // polling first = more stable
      reconnectionAttempts:  5,
      reconnectionDelay:     2000,
      timeout:               10000,
      autoConnect:           true,
    });

    globalSocket.on('connect', () => {
      console.log('🔌 Socket connected:', globalSocket.id);
      globalSocket.emit('join-session', sessionId);
    });

    globalSocket.on('progress', (data) => {
      if (mountedRef.current) setProgress(data);
    });

    globalSocket.on('connect_error', () => {
      // Silent — progress bar still works via polling
    });

    globalSocket.on('disconnect', () => {
      console.log('🔌 Socket disconnected');
    });

    return () => {
      mountedRef.current = false;
      // Don't disconnect on unmount — keep alive for re-renders
    };
  }, []);

  // Re-join room when sessionId changes
  useEffect(() => {
    if (globalSocket?.connected) {
      globalSocket.emit('join-session', sessionId);
    }
  }, [sessionId]);

  return globalSocket;
}
