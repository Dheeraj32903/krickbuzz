import { useCallback, useEffect, useRef, useState } from 'react';
import { buildWsUrl } from '../api/client';

export function useMatchSocket(matchId, { onBall, onCommentary, onChat, onMatchReset, initialSince = 0 }) {
  const [status, setStatus] = useState('connecting');
  const lastSeqRef = useRef(initialSince);
  const wsRef = useRef(null);
  const manualCloseRef = useRef(false);
  const retryCountRef = useRef(0);
  const retryTimerRef = useRef(null);

  const callbacksRef = useRef({ onBall, onCommentary, onChat, onMatchReset });
  useEffect(() => {
    callbacksRef.current = { onBall, onCommentary, onChat, onMatchReset };
  }, [onBall, onCommentary, onChat, onMatchReset]);

  const setLastSeq = useCallback((seq) => {
    if (typeof seq === 'number' && seq >= 0) {
      if (seq === 0 || seq > lastSeqRef.current) {
        lastSeqRef.current = seq;
      }
    }
  }, []);

  const connect = useCallback(() => {
    if (!matchId) return;
    manualCloseRef.current = false;
    setStatus(retryCountRef.current > 0 ? 'reconnecting' : 'connecting');

    const socket = new WebSocket(buildWsUrl(matchId, lastSeqRef.current));
    wsRef.current = socket;

    socket.onopen = () => {
      retryCountRef.current = 0;
      setStatus('live');
    };

    socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        const type = String(msg.type || '').toLowerCase();
        if (type === 'ball' && msg.data) {
          const seq = Number(msg.seq ?? msg.data.seq ?? 0);
          if (seq > lastSeqRef.current) {
            lastSeqRef.current = seq;
            callbacksRef.current.onBall?.(msg.data);
          }
        } else if (type === 'commentary' && msg.data) {
          callbacksRef.current.onCommentary?.(msg.data);
        } else if (type === 'chat' && msg.data) {
          callbacksRef.current.onChat?.(msg.data);
        } else if (type === 'match_reset' && msg.data) {
          lastSeqRef.current = 0;
          callbacksRef.current.onMatchReset?.(msg.data);
        }
      } catch {
        // Ignore malformed payloads
      }
    };

    socket.onerror = () => socket.close();

    socket.onclose = () => {
      if (manualCloseRef.current) {
        setStatus('disconnected');
        return;
      }
      setStatus('reconnecting');
      const delay = Math.min(10000, 1000 * Math.pow(1.5, retryCountRef.current));
      retryCountRef.current += 1;
      retryTimerRef.current = setTimeout(connect, delay);
    };
  }, [matchId]);

  useEffect(() => {
    connect();
    return () => {
      manualCloseRef.current = true;
      clearTimeout(retryTimerRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const disconnectForTest = useCallback(() => {
    manualCloseRef.current = true;
    clearTimeout(retryTimerRef.current);
    wsRef.current?.close();
    setStatus('disconnected');
  }, []);

  const reconnectNow = useCallback(() => {
    clearTimeout(retryTimerRef.current);
    retryCountRef.current = 0;
    connect();
  }, [connect]);

  return { status, lastSeqRef, setLastSeq, disconnectForTest, reconnectNow };
}
