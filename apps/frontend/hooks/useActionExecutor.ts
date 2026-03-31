/**
 * useActionExecutor - Executes actions when a command is matched.
 *
 * Supports:
 *   play_audio  – plays audio from URL or bundled asset via expo-av
 *   smart_home  – placeholder (shows feedback, no real integration yet)
 *   alexa_routine – placeholder (shows feedback, no real integration yet)
 *   custom      – fires a POST webhook to the configured URL
 */

import { useState, useCallback, useRef } from 'react';
import { Platform, Alert } from 'react-native';
import { Audio } from 'expo-av';
import { ActionConfig, ActionType, Command } from '@my-app/types';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ExecutionStatus = 'idle' | 'executing' | 'success' | 'error';

export interface ExecutionResult {
  status: ExecutionStatus;
  message: string;
  actionType: ActionType;
  duration?: number; // ms
}

// ─── Built-in audio assets for common commands ────────────────────────────────

const BUILT_IN_AUDIO: Record<string, string> = {
  // Free public-domain nursery rhyme clips (short previews)
  old_macdonald:
    'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  twinkle_twinkle:
    'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3',
  wheels_on_bus:
    'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3',
  // Fallback notification sound
  notification:
    'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3',
};

/**
 * Try to pick a built-in audio URL based on the command's intent key.
 */
function resolveAudioUrl(config: ActionConfig, intentKey?: string): string | null {
  // 1) Explicit audioUrl in config
  if (config.audioUrl && config.audioUrl.trim().length > 0) {
    return config.audioUrl.trim();
  }
  // 2) Check description for keywords → map to built-in
  const desc = (config.description || '').toLowerCase();
  const key = (intentKey || '').toLowerCase();
  if (desc.includes('macdonald') || key.includes('macdonald')) {
    return BUILT_IN_AUDIO.old_macdonald;
  }
  if (desc.includes('twinkle') || key.includes('twinkle')) {
    return BUILT_IN_AUDIO.twinkle_twinkle;
  }
  if (desc.includes('wheels') || desc.includes('bus') || key.includes('wheels') || key.includes('bus')) {
    return BUILT_IN_AUDIO.wheels_on_bus;
  }
  // 3) Generic fallback
  return BUILT_IN_AUDIO.notification;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useActionExecutor() {
  const [status, setStatus] = useState<ExecutionStatus>('idle');
  const [lastResult, setLastResult] = useState<ExecutionResult | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);

  /** Stop any currently playing audio */
  const stopAudio = useCallback(async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch {
        // ignore – might already be unloaded
      }
      soundRef.current = null;
    }
  }, []);

  /** Execute an action from a command's config */
  const executeAction = useCallback(
    async (command: Command): Promise<ExecutionResult> => {
      const config = command.actionConfig;
      const startTime = Date.now();
      setStatus('executing');

      try {
        let result: ExecutionResult;

        switch (config.actionType) {
          // ── Play Audio ────────────────────────────────────────────────
          case 'play_audio': {
            await stopAudio();

            const url = resolveAudioUrl(config, command.normalizedIntentKey);
            if (!url) {
              throw new Error('No audio URL configured. Go to Action settings and add an audio URL.');
            }

            // Configure audio mode for playback
            await Audio.setAudioModeAsync({
              playsInSilentModeIOS: true,
              staysActiveInBackground: false,
              shouldDuckAndroid: true,
            });

            const { sound } = await Audio.Sound.createAsync(
              { uri: url },
              { shouldPlay: true, volume: 1.0 }
            );
            soundRef.current = sound;

            // Auto-cleanup when playback finishes
            sound.setOnPlaybackStatusUpdate((playbackStatus) => {
              if (playbackStatus.isLoaded && playbackStatus.didJustFinish) {
                sound.unloadAsync();
                soundRef.current = null;
              }
            });

            result = {
              status: 'success',
              message: `Playing: ${config.description || command.label}`,
              actionType: 'play_audio',
              duration: Date.now() - startTime,
            };
            break;
          }

          // ── Smart Home ────────────────────────────────────────────────
          case 'smart_home': {
            const device = config.deviceId || config.description || 'Unknown device';
            const action = config.deviceAction || 'toggle';

            // Simulate a delay as if calling a real API
            await new Promise((r) => setTimeout(r, 800));

            result = {
              status: 'success',
              message: `Smart Home: ${action.toUpperCase()} → ${device}\n(Integration coming soon — this is a preview)`,
              actionType: 'smart_home',
              duration: Date.now() - startTime,
            };
            break;
          }

          // ── Alexa Routine ─────────────────────────────────────────────
          case 'alexa_routine': {
            const phrase = config.alexaRoutinePhrase || config.description || command.label;

            await new Promise((r) => setTimeout(r, 800));

            result = {
              status: 'success',
              message: `Alexa Routine: "${phrase}"\n(Alexa integration coming soon — this is a preview)`,
              actionType: 'alexa_routine',
              duration: Date.now() - startTime,
            };
            break;
          }

          // ── Custom / Webhook ──────────────────────────────────────────
          case 'custom': {
            const webhookUrl = config.metadata?.webhookUrl || config.description;
            if (webhookUrl && webhookUrl.startsWith('http')) {
              try {
                const response = await fetch(webhookUrl, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    commandId: command.commandId,
                    label: command.label,
                    intentKey: command.normalizedIntentKey,
                    timestamp: new Date().toISOString(),
                  }),
                });
                result = {
                  status: response.ok ? 'success' : 'error',
                  message: response.ok
                    ? `Webhook called successfully (${response.status})`
                    : `Webhook returned ${response.status}`,
                  actionType: 'custom',
                  duration: Date.now() - startTime,
                };
              } catch (err: any) {
                throw new Error(`Webhook failed: ${err.message}`);
              }
            } else {
              await new Promise((r) => setTimeout(r, 500));
              result = {
                status: 'success',
                message: `Custom action: ${config.description || command.label}\n(Configure a webhook URL for real execution)`,
                actionType: 'custom',
                duration: Date.now() - startTime,
              };
            }
            break;
          }

          default:
            result = {
              status: 'error',
              message: `Unknown action type: ${config.actionType}`,
              actionType: config.actionType,
              duration: Date.now() - startTime,
            };
        }

        setStatus(result.status);
        setLastResult(result);
        return result;
      } catch (error: any) {
        const result: ExecutionResult = {
          status: 'error',
          message: error.message || 'Action execution failed',
          actionType: config.actionType,
          duration: Date.now() - startTime,
        };
        setStatus('error');
        setLastResult(result);
        return result;
      }
    },
    [stopAudio]
  );

  /** Reset state back to idle */
  const resetStatus = useCallback(() => {
    setStatus('idle');
    setLastResult(null);
  }, []);

  return {
    executeAction,
    stopAudio,
    resetStatus,
    status,
    lastResult,
    isExecuting: status === 'executing',
  };
}

/** Show a platform-appropriate notification of action result */
export function showActionFeedback(result: ExecutionResult) {
  const title = result.status === 'success' ? 'Action Executed' : 'Action Failed';
  if (Platform.OS === 'web') {
    alert(`${title}\n${result.message}`);
  } else {
    Alert.alert(title, result.message);
  }
}
