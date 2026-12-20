import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_URL } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export function useSocket(handlers = {}) {
  const { token } = useAuth();
  const [connected, setConnected] = useState(false);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!token) {
      setConnected(false);
      return undefined;
    }

    const socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
    });

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('connect_error', () => setConnected(false));

    socket.on('request:captured', (data) => handlersRef.current.onRequestCaptured?.(data));
    socket.on('request:updated', (data) => handlersRef.current.onRequestUpdated?.(data));
    socket.on('stats:updated', (data) => handlersRef.current.onStatsUpdated?.(data));
    socket.on('attempt:created', (data) => handlersRef.current.onAttemptCreated?.(data));

    return () => {
      socket.disconnect();
      setConnected(false);
    };
  }, [token]);

  return { connected };
}
