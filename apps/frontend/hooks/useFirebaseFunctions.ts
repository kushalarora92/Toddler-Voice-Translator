import { httpsCallable, HttpsCallableResult } from 'firebase/functions';
import { functions } from '../config/firebase';
import {
  UserProfile,
  UpdateProfileData,
  ApiResponse,
  Command,
  CreateCommandData,
  UpdateCommandData,
  CommandSample,
  CreateSampleData,
  RecognitionEvent,
  DashboardStats,
  HouseholdSettings,
} from '@my-app/types';

/**
 * Hook to interact with Firebase Cloud Functions
 */
export const useFirebaseFunctions = () => {
  // ─── User Profile ───────────────────────────────────────────────────────────

  const getUserInfo = async (): Promise<UserProfile> => {
    const fn = httpsCallable<void, UserProfile>(functions, 'getUserInfo');
    const result: HttpsCallableResult<UserProfile> = await fn();
    return result.data;
  };

  const updateUserProfile = async (data: UpdateProfileData): Promise<{ success: boolean; message: string; data: any }> => {
    const fn = httpsCallable<UpdateProfileData, { success: boolean; message: string; data: any }>(
      functions, 'updateUserProfile'
    );
    const result = await fn(data);
    return result.data;
  };

  const scheduleAccountDeletion = async (): Promise<ApiResponse<{ deletionDate: string }>> => {
    const fn = httpsCallable<void, ApiResponse<{ deletionDate: string }>>(functions, 'scheduleAccountDeletion');
    const result: HttpsCallableResult<ApiResponse<{ deletionDate: string }>> = await fn();
    return result.data;
  };

  const cancelAccountDeletion = async (): Promise<ApiResponse<null>> => {
    const fn = httpsCallable<void, ApiResponse<null>>(functions, 'cancelAccountDeletion');
    const result: HttpsCallableResult<ApiResponse<null>> = await fn();
    return result.data;
  };

  // ─── Commands ───────────────────────────────────────────────────────────────

  const getCommands = async (): Promise<Command[]> => {
    const fn = httpsCallable<void, ApiResponse<Command[]>>(functions, 'getCommands');
    const result = await fn();
    return result.data.data || [];
  };

  const createCommand = async (data: CreateCommandData): Promise<Command> => {
    const fn = httpsCallable<CreateCommandData, ApiResponse<Command>>(functions, 'createCommand');
    const result = await fn(data);
    return result.data.data!;
  };

  const updateCommand = async (data: UpdateCommandData): Promise<Partial<Command>> => {
    const fn = httpsCallable<UpdateCommandData, ApiResponse<Partial<Command>>>(functions, 'updateCommand');
    const result = await fn(data);
    return result.data.data!;
  };

  const deleteCommand = async (commandId: string): Promise<void> => {
    const fn = httpsCallable<{ commandId: string }, ApiResponse<null>>(functions, 'deleteCommand');
    await fn({ commandId });
  };

  // ─── Samples ────────────────────────────────────────────────────────────────

  const getSamples = async (commandId: string): Promise<CommandSample[]> => {
    const fn = httpsCallable<{ commandId: string }, ApiResponse<CommandSample[]>>(functions, 'getSamples');
    const result = await fn({ commandId });
    return result.data.data || [];
  };

  const addSample = async (data: CreateSampleData): Promise<CommandSample> => {
    const fn = httpsCallable<CreateSampleData, ApiResponse<CommandSample>>(functions, 'addSample');
    const result = await fn(data);
    return result.data.data!;
  };

  const deleteSample = async (commandId: string, sampleId: string): Promise<void> => {
    const fn = httpsCallable<{ commandId: string; sampleId: string }, ApiResponse<null>>(functions, 'deleteSample');
    await fn({ commandId, sampleId });
  };

  // ─── Recognition ────────────────────────────────────────────────────────────

  const logRecognitionEvent = async (data: Omit<RecognitionEvent, 'eventId' | 'createdAt'>): Promise<RecognitionEvent> => {
    const fn = httpsCallable<Omit<RecognitionEvent, 'eventId' | 'createdAt'>, ApiResponse<RecognitionEvent>>(
      functions, 'logRecognitionEvent'
    );
    const result = await fn(data);
    return result.data.data!;
  };

  const getRecognitionEvents = async (limit?: number): Promise<RecognitionEvent[]> => {
    const fn = httpsCallable<{ limit?: number }, ApiResponse<RecognitionEvent[]>>(functions, 'getRecognitionEvents');
    const result = await fn({ limit });
    return result.data.data || [];
  };

  // ─── Dashboard ──────────────────────────────────────────────────────────────

  const getDashboardStats = async (): Promise<DashboardStats> => {
    const fn = httpsCallable<void, ApiResponse<DashboardStats>>(functions, 'getDashboardStats');
    const result = await fn();
    return result.data.data!;
  };

  // ─── Settings ───────────────────────────────────────────────────────────────

  const getHouseholdSettings = async (): Promise<HouseholdSettings | null> => {
    const fn = httpsCallable<void, ApiResponse<HouseholdSettings | null>>(functions, 'getHouseholdSettings');
    const result = await fn();
    return result.data.data ?? null;
  };

  const updateHouseholdSettings = async (data: Partial<HouseholdSettings>): Promise<HouseholdSettings> => {
    const fn = httpsCallable<Partial<HouseholdSettings>, ApiResponse<HouseholdSettings>>(functions, 'updateHouseholdSettings');
    const result = await fn(data);
    return result.data.data!;
  };

  return {
    // Profile
    getUserInfo,
    updateUserProfile,
    scheduleAccountDeletion,
    cancelAccountDeletion,
    // Commands
    getCommands,
    createCommand,
    updateCommand,
    deleteCommand,
    // Samples
    getSamples,
    addSample,
    deleteSample,
    // Recognition
    logRecognitionEvent,
    getRecognitionEvents,
    // Dashboard
    getDashboardStats,
    // Settings
    getHouseholdSettings,
    updateHouseholdSettings,
  };
};
