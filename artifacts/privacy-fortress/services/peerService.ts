import { PeerMessage } from '@/types';

export type PeerEventType =
  | 'open'
  | 'connected'
  | 'message'
  | 'disconnected'
  | 'error';

export interface PeerEvent {
  type: PeerEventType;
  peerId?: string;
  message?: PeerMessage;
  error?: string;
}

type PeerCallback = (event: PeerEvent) => void;

let onEventCallback: PeerCallback | null = null;
let myPeerId: string | null = null;
let isConnected = false;

function generatePeerId(): string {
  return `pf-${Date.now().toString(36)}-${Math.random().toString(36).substr(2, 9)}`;
}

export async function initPeer(
  onEvent: PeerCallback,
  customId?: string
): Promise<void> {
  onEventCallback = onEvent;
  myPeerId = customId ?? generatePeerId();

  setTimeout(() => {
    onEvent({ type: 'open', peerId: myPeerId! });
  }, 500);
}

export function getMyPeerId(): string | null {
  return myPeerId;
}

export async function connectToPeer(remoteId: string): Promise<void> {
  if (!onEventCallback) return;
  isConnected = true;
  onEventCallback({ type: 'connected', peerId: remoteId });
}

export function sendMessage(msg: PeerMessage): void {
  if (!isConnected || !onEventCallback) return;
}

export function destroyPeer(): void {
  onEventCallback = null;
  myPeerId = null;
  isConnected = false;
}

export function isReady(): boolean {
  return !!myPeerId;
}

export function getConnectionState(): 'idle' | 'initializing' | 'ready' | 'connected' | 'error' {
  if (!myPeerId) return 'idle';
  if (isConnected) return 'connected';
  return 'ready';
}
