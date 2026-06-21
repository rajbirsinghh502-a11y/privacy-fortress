import { useCallback, useEffect, useRef, useState } from 'react';
import { ChatMessage } from '@/types';
import * as DB from '@/services/database';
import * as PeerSvc from '@/services/peerService';
import { MESSAGE_TTL_MS, PRUNE_INTERVAL_MS } from '@/constants';

type ConnectionState = 'idle' | 'initializing' | 'ready' | 'connected' | 'error';

export function useP2PChat(enabled: boolean, messageTTLMs = MESSAGE_TTL_MS) {
  const [myPeerId, setMyPeerId] = useState<string | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const destroyTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const pruneInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  function scheduleDestruct(msg: ChatMessage) {
    const remaining = msg.expiresAt - Date.now();
    if (remaining <= 0) {
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      return;
    }
    const t = setTimeout(() => {
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      DB.pruneExpired().catch(() => {});
    }, remaining);
    destroyTimers.current.set(msg.id, t);
  }

  useEffect(() => {
    if (!enabled) return;

    setConnectionState('initializing');

    DB.loadMessages()
      .then((msgs) => {
        setMessages(msgs);
        msgs.forEach(scheduleDestruct);
      })
      .catch(() => {});

    PeerSvc.initPeer((event) => {
      if (event.type === 'open') {
        setMyPeerId(event.peerId ?? null);
        setConnectionState('ready');
      } else if (event.type === 'connected') {
        setConnectionState('connected');
      } else if (event.type === 'message' && event.message) {
        const msg: ChatMessage = {
          ...event.message,
          peerId: event.peerId ?? 'unknown',
          status: 'delivered',
          isOwn: false,
        };
        setMessages((prev) => [...prev, msg]);
        DB.insertMessage(msg).catch(() => {});
        scheduleDestruct(msg);
      } else if (event.type === 'disconnected') {
        setConnectionState('ready');
      } else if (event.type === 'error') {
        setError(event.error ?? 'Unknown error');
        setConnectionState('error');
      }
    }).catch(() => {
      setConnectionState('error');
    });

    pruneInterval.current = setInterval(() => {
      DB.pruneExpired().catch(() => {});
      setMessages((prev) => prev.filter((m) => m.expiresAt > Date.now()));
    }, PRUNE_INTERVAL_MS);

    return () => {
      PeerSvc.destroyPeer();
      destroyTimers.current.forEach((t) => clearTimeout(t));
      destroyTimers.current.clear();
      if (pruneInterval.current) clearInterval(pruneInterval.current);
    };
  }, [enabled]);

  const connect = useCallback((peerId: string) => {
    PeerSvc.connectToPeer(peerId).catch(() => {});
  }, []);

  const sendText = useCallback(
    async (text: string) => {
      if (!myPeerId) return;
      const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const now = Date.now();
      const msg: ChatMessage = {
        id,
        peerId: myPeerId,
        content: text,
        type: 'text',
        timestamp: now,
        expiresAt: now + messageTTLMs,
        status: 'sending',
        isOwn: true,
      };
      setMessages((prev) => [...prev, msg]);
      await DB.insertMessage(msg);
      scheduleDestruct(msg);
      PeerSvc.sendMessage({
        id: msg.id,
        content: msg.content,
        type: msg.type,
        timestamp: msg.timestamp,
        expiresAt: msg.expiresAt,
      });
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status: 'sent' } : m))
      );
    },
    [myPeerId, messageTTLMs]
  );

  const clearAll = useCallback(async () => {
    destroyTimers.current.forEach((t) => clearTimeout(t));
    destroyTimers.current.clear();
    await DB.wipeAllMessages();
    setMessages([]);
  }, []);

  return { myPeerId, connectionState, messages, connect, sendText, clearAll, error };
}
