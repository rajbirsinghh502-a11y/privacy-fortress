export interface ChatMessage {
  id: string;
  peerId: string;
  content: string;
  type: 'text' | 'image' | 'file';
  timestamp: number;
  expiresAt: number;
  status: 'sending' | 'sent' | 'delivered' | 'failed';
  isOwn: boolean;
  filePath?: string;
  mimeType?: string;
}

export interface PeerMessage {
  id: string;
  content: string;
  type: 'text' | 'image' | 'file';
  timestamp: number;
  expiresAt: number;
}

export interface TimeWindow {
  start: string;
  end: string;
  days: number[];
}

export interface AdminSchedule {
  scheduleEnabled: boolean;
  allowedWindows: TimeWindow[];
  lockoutMessage?: string;
}

export interface HiddenMediaFile {
  id: string;
  filePath: string;
  mimeType: string;
  createdAt: number;
}

export interface FeatureFlags {
  isAppEnabled: boolean;
  p2pEnabled: boolean;
  panicShakeEnabled: boolean;
  faceGuardianEnabled: boolean;
  messageTTLSeconds: number;
  incognitoWebViewEnabled: boolean;
  mediaStorageEnabled: boolean;
  scheduleEnabled: boolean;
  [key: string]: any;
}

export interface DynamicFlag {
  id: string;
  key: string;
  label: string;
  description: string;
  type: 'boolean' | 'number' | 'string' | 'select';
  defaultValue: any;
  value: any;
  enabled: boolean;
  category: 'Security' | 'Chat' | 'UI' | 'Media' | 'Admin' | 'Experimental';
  options?: string[];
  createdAt: number;
  updatedAt: number;
}
