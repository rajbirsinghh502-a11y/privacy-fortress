export const CORNER_SEQUENCE: ('TL' | 'TR' | 'BL' | 'BR')[] = ['TL', 'BR', 'TR', 'BL'];
export const CORNER_ZONE_SIZE = 80;
export const SEQUENCE_TIMEOUT_MS = 3000;
export const MESSAGE_TTL_MS = 60000;
export const SHAKE_THRESHOLD = 1.8;
export const SHAKE_REQUIRED = 4;
export const SHAKE_WINDOW_MS = 800;
export const SHAKE_COOLDOWN_MS = 2000;
export const FACE_THRESHOLD = 5;
export const FACE_COOLDOWN_MS = 3000;
export const SCHEDULE_REEVAL_MS = 30000;
export const PRUNE_INTERVAL_MS = 10000;
export const ADMIN_PIN = '000000'; // CHANGE BEFORE PRODUCTION
export const COLORS = {
  background: '#000000',
  accent: '#00FF85',
  card: '#111111',
  border: '#1E1E1E',
  text: '#FFFFFF',
  dimmed: 'rgba(255,255,255,0.5)',
  error: '#FF4444',
  amber: '#FFA500',
};
export const FIRESTORE_COLLECTION_CONFIG = 'admin_config';
export const FIRESTORE_COLLECTION_FLAGS = 'feature_registry';
export const FIRESTORE_DOC_GLOBAL = 'global';
export const FIRESTORE_DOC_SCHEDULE = 'schedule';
export const REMOTE_CONFIG_KEY = 'feature_flags';
export const SQLITE_DB_NAME = 'pf_messages.db';
export const HIDDEN_MEDIA_DIR = '.pfmedia/';
