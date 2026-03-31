/**
 * Shared types for Toddler Voice Translator
 * Used across frontend, backend, and cloud functions
 */

// ─── Account & Auth ───────────────────────────────────────────────────────────

export const DELETION_STATUS = {
  ACTIVE: 'active',
  SCHEDULED_FOR_DELETION: 'scheduled_for_deletion',
} as const;

export type DeletionStatus = typeof DELETION_STATUS[keyof typeof DELETION_STATUS];

/**
 * User profile data structure stored in Firestore
 */
export interface UserProfile {
  uid: string;
  email: string | null;
  displayName?: string | null;
  status?: 'active' | 'inactive';
  createdAt?: any;
  updatedAt?: any;
  // Account deletion tracking
  deletionStatus?: DeletionStatus;
  deletionScheduledAt?: any;
  deletionExecutionDate?: string;
  // App-specific profile fields
  childNickname?: string;
  childAgeMonths?: number;
  householdName?: string;
  onboardingCompleted?: boolean;
  microphonePermissionGranted?: boolean;
  audioRetentionPreference?: AudioRetentionPreference;
  allowCloudProcessing?: boolean;
  analyticsOptIn?: boolean;
}

export type AudioRetentionPreference = 'minimal' | 'standard' | 'extended';

/**
 * Update profile request data
 */
export interface UpdateProfileData {
  displayName?: string;
  status?: 'active' | 'inactive';
  childNickname?: string;
  childAgeMonths?: number;
  householdName?: string;
  onboardingCompleted?: boolean;
  microphonePermissionGranted?: boolean;
  audioRetentionPreference?: AudioRetentionPreference;
  allowCloudProcessing?: boolean;
  analyticsOptIn?: boolean;
  [key: string]: any;
}

/**
 * Generic API response wrapper
 */
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
}

// ─── Action Types ─────────────────────────────────────────────────────────────

export type ActionProvider = 'alexa' | 'direct' | 'local' | 'app';

export type ActionType =
  | 'play_audio'
  | 'smart_home'
  | 'alexa_routine'
  | 'custom';

export interface ActionConfig {
  actionType: ActionType;
  provider: ActionProvider;
  /** For play_audio: URL or asset reference */
  audioUrl?: string;
  /** For smart_home: device ID */
  deviceId?: string;
  /** For smart_home: desired state */
  deviceAction?: 'on' | 'off' | 'toggle';
  /** For alexa_routine: routine trigger phrase */
  alexaRoutinePhrase?: string;
  /** Human-readable description of the action */
  description?: string;
  /** Extra metadata */
  metadata?: Record<string, any>;
}

export type FallbackBehavior = 'no_op' | 'parent_confirm' | 'play_fallback_sound';

// ─── Commands ─────────────────────────────────────────────────────────────────

export interface Command {
  commandId: string;
  /** Parent-friendly label, e.g. "Play Old MacDonald" */
  label: string;
  /** Optional description */
  description?: string;
  /** Canonical intent key, e.g. "play_old_macdonald" */
  normalizedIntentKey: string;
  /** Description of what the child might say */
  samplePhraseDescription?: string;
  /** Is this command currently active? */
  enabled: boolean;
  /** Action config */
  actionType: ActionType;
  actionConfig: ActionConfig;
  /** What to do on low confidence */
  fallbackBehavior: FallbackBehavior;
  /** Override default threshold (0-1) */
  confidenceThresholdOverride?: number;
  /** Number of recorded samples */
  sampleCount: number;
  /** Icon name (FontAwesome) for display */
  iconName?: string;
  /** Color for the command card */
  color?: string;
  lastTrainedAt?: any;
  createdAt?: any;
  updatedAt?: any;
}

export interface CreateCommandData {
  label: string;
  description?: string;
  normalizedIntentKey: string;
  samplePhraseDescription?: string;
  actionType: ActionType;
  actionConfig: ActionConfig;
  fallbackBehavior?: FallbackBehavior;
  confidenceThresholdOverride?: number;
  iconName?: string;
  color?: string;
}

export interface UpdateCommandData {
  commandId: string;
  label?: string;
  description?: string;
  samplePhraseDescription?: string;
  enabled?: boolean;
  actionType?: ActionType;
  actionConfig?: ActionConfig;
  fallbackBehavior?: FallbackBehavior;
  confidenceThresholdOverride?: number;
  iconName?: string;
  color?: string;
}

// ─── Command Samples ──────────────────────────────────────────────────────────

export interface CommandSample {
  sampleId: string;
  commandId: string;
  /** Storage path or URL to the audio file */
  audioFileUrl?: string;
  storagePath?: string;
  /** Duration in ms */
  durationMs?: number;
  /** Parent label or transcript */
  transcriptOrParentLabel?: string;
  /** Where recording came from */
  recordingSource: 'app' | 'upload';
  /** Was noise detected? */
  noiseFlag?: boolean;
  /** Embedding data */
  embeddingVector?: number[];
  embeddingRef?: string;
  embeddingModelVersion?: string;
  embeddedAt?: any;
  createdAt?: any;
  updatedAt?: any;
}

export interface CreateSampleData {
  commandId: string;
  audioFileUrl?: string;
  storagePath?: string;
  durationMs?: number;
  transcriptOrParentLabel?: string;
  recordingSource: 'app' | 'upload';
  noiseFlag?: boolean;
}

// ─── Recognition Events ───────────────────────────────────────────────────────

export type RecognitionStatus =
  | 'matched'
  | 'low_confidence'
  | 'no_match'
  | 'action_failed'
  | 'action_succeeded';

export interface RankedMatch {
  commandId: string;
  commandLabel: string;
  score: number;
}

export interface RecognitionEvent {
  eventId: string;
  inputSource: 'live' | 'test' | 'upload';
  predictedCommandId?: string | null;
  predictedCommandLabel?: string;
  rankedMatches?: RankedMatch[];
  confidenceScore: number;
  status: RecognitionStatus;
  actionExecutionId?: string;
  createdAt?: any;
}

// ─── Action Executions ────────────────────────────────────────────────────────

export type ActionExecutionStatus =
  | 'pending'
  | 'success'
  | 'failed'
  | 'skipped';

export interface ActionExecution {
  executionId: string;
  commandId: string;
  commandLabel: string;
  actionType: ActionType;
  actionPayloadSummary?: string;
  provider: ActionProvider;
  status: ActionExecutionStatus;
  errorCode?: string;
  errorMessage?: string;
  createdAt?: any;
  updatedAt?: any;
}

// ─── Household Settings ───────────────────────────────────────────────────────

export type ListeningMode = 'tap_to_listen' | 'continuous';
export type LowConfidenceBehavior = 'no_op' | 'parent_confirm' | 'play_fallback';

export interface HouseholdSettings {
  preferredListeningMode: ListeningMode;
  defaultConfidenceThreshold: number;
  lowConfidenceBehavior: LowConfidenceBehavior;
  audioRetentionPreference: AudioRetentionPreference;
  allowCloudProcessing: boolean;
  analyticsOptIn: boolean;
  createdAt?: any;
  updatedAt?: any;
}

// ─── Dashboard Stats ──────────────────────────────────────────────────────────

export interface DashboardStats {
  totalCommands: number;
  activeCommands: number;
  totalSamples: number;
  totalRecognitions: number;
  successfulRecognitions: number;
  recentRecognitions: RecognitionEvent[];
  setupProgress: SetupProgress;
}

export interface SetupProgress {
  profileComplete: boolean;
  firstCommandCreated: boolean;
  firstSampleRecorded: boolean;
  firstRecognitionAttempted: boolean;
  microphonePermitted: boolean;
  totalSteps: number;
  completedSteps: number;
}

// ─── Command Templates (preset suggestions) ──────────────────────────────────

export interface CommandTemplate {
  label: string;
  normalizedIntentKey: string;
  description: string;
  samplePhraseDescription: string;
  actionType: ActionType;
  defaultActionConfig: ActionConfig;
  iconName: string;
  color: string;
}

export const COMMAND_TEMPLATES: CommandTemplate[] = [
  {
    label: 'Play Old MacDonald',
    normalizedIntentKey: 'play_old_macdonald',
    description: 'Plays the Old MacDonald Had a Farm song',
    samplePhraseDescription: '"Old MacDonald", "MacDonald song", "farm song"',
    actionType: 'play_audio',
    defaultActionConfig: {
      actionType: 'play_audio',
      provider: 'local',
      description: 'Play Old MacDonald Had a Farm',
    },
    iconName: 'music',
    color: '#FF6B6B',
  },
  {
    label: 'Play Wheels on the Bus',
    normalizedIntentKey: 'play_wheels_on_bus',
    description: 'Plays The Wheels on the Bus song',
    samplePhraseDescription: '"Wheels on the bus", "bus song", "wheels"',
    actionType: 'play_audio',
    defaultActionConfig: {
      actionType: 'play_audio',
      provider: 'local',
      description: 'Play Wheels on the Bus',
    },
    iconName: 'music',
    color: '#4ECDC4',
  },
  {
    label: 'Turn Lamp On',
    normalizedIntentKey: 'turn_lamp_on',
    description: 'Turns on the nursery lamp',
    samplePhraseDescription: '"Light on", "lamp on", "turn on light"',
    actionType: 'smart_home',
    defaultActionConfig: {
      actionType: 'smart_home',
      provider: 'direct',
      deviceAction: 'on',
      description: 'Turn nursery lamp on',
    },
    iconName: 'lightbulb-o',
    color: '#FFE66D',
  },
  {
    label: 'Turn Lamp Off',
    normalizedIntentKey: 'turn_lamp_off',
    description: 'Turns off the nursery lamp',
    samplePhraseDescription: '"Light off", "lamp off", "turn off light"',
    actionType: 'smart_home',
    defaultActionConfig: {
      actionType: 'smart_home',
      provider: 'direct',
      deviceAction: 'off',
      description: 'Turn nursery lamp off',
    },
    iconName: 'lightbulb-o',
    color: '#A8A8A8',
  },
  {
    label: 'Play Bedtime Sounds',
    normalizedIntentKey: 'play_bedtime_sounds',
    description: 'Plays calming bedtime white noise or lullabies',
    samplePhraseDescription: '"Bedtime", "night night", "sleep sounds", "lullaby"',
    actionType: 'play_audio',
    defaultActionConfig: {
      actionType: 'play_audio',
      provider: 'local',
      description: 'Play bedtime sounds',
    },
    iconName: 'moon-o',
    color: '#6C5CE7',
  },
  {
    label: 'Play Animal Sounds',
    normalizedIntentKey: 'play_animal_sounds',
    description: 'Plays fun animal sounds',
    samplePhraseDescription: '"Animal sounds", "animals", "moo", "woof"',
    actionType: 'play_audio',
    defaultActionConfig: {
      actionType: 'play_audio',
      provider: 'local',
      description: 'Play animal sounds',
    },
    iconName: 'paw',
    color: '#00B894',
  },
];

// ─── Command Icon/Color Presets ───────────────────────────────────────────────

export const COMMAND_COLORS = [
  '#FF6B6B', // coral
  '#4ECDC4', // teal
  '#FFE66D', // yellow
  '#6C5CE7', // purple
  '#00B894', // green
  '#FD79A8', // pink
  '#0984E3', // blue
  '#E17055', // orange
  '#A29BFE', // lavender
  '#55A3F5', // sky blue
];

export const COMMAND_ICONS: Array<{ name: string; label: string }> = [
  { name: 'music', label: 'Music' },
  { name: 'lightbulb-o', label: 'Light' },
  { name: 'moon-o', label: 'Moon' },
  { name: 'paw', label: 'Animal' },
  { name: 'book', label: 'Story' },
  { name: 'star', label: 'Star' },
  { name: 'heart', label: 'Heart' },
  { name: 'bell', label: 'Bell' },
  { name: 'sun-o', label: 'Sun' },
  { name: 'cloud', label: 'Cloud' },
  { name: 'home', label: 'Home' },
  { name: 'play', label: 'Play' },
];
