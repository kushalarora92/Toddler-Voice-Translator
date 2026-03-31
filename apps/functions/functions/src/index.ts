/**
 * Cloud Functions for Toddler Voice Translator
 */

import {setGlobalOptions} from "firebase-functions";
import {onRequest} from "firebase-functions/https";
import {onCall, HttpsError} from "firebase-functions/v2/https";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import {
  UserProfile,
  UpdateProfileData,
  ApiResponse,
  DELETION_STATUS,
  Command,
  CreateCommandData,
  UpdateCommandData,
  CommandSample,
  CreateSampleData,
  RecognitionEvent,
  HouseholdSettings,
  DashboardStats,
  SetupProgress,
} from "@my-app/types";

// Initialize Firebase Admin SDK
admin.initializeApp();

// Get Firestore instance
const db = admin.firestore();
db.settings({ignoreUndefinedProperties: true});

setGlobalOptions({maxInstances: 10});

/**
 * Sample HTTP function
 */
export const helloWorld = onRequest((request, response) => {
  logger.info("Hello logs!", {structuredData: true});
  response.send("Hello from Toddler Voice Translator!");
});

// ─── User Profile Functions ───────────────────────────────────────────────────

export const getUserInfo = onCall(async (request): Promise<UserProfile> => {
  if (!request.auth) {
    throw new HttpsError(
      "unauthenticated",
      "User must be authenticated to call this function"
    );
  }

  const userId = request.auth.uid;

  try {
    logger.info(`Fetching user info for userId: ${userId}`);

    const userDoc = await db.collection("users").doc(userId).get();

    if (!userDoc.exists) {
      logger.info(`User document not found for userId: ${userId}`);
      return {
        uid: userId,
        email: request.auth.token.email || null,
        displayName: request.auth.token.name || null,
        status: "inactive",
      };
    }

    const userData = userDoc.data();
    logger.info(`User info retrieved for userId: ${userId}`);

    return {
      uid: userId,
      email: request.auth.token.email || null,
      ...userData,
    };
  } catch (error) {
    logger.error("Error fetching user info:", error);
    throw new HttpsError("internal", "Failed to fetch user information", error);
  }
});

export const updateUserProfile = onCall(
  async (request): Promise<ApiResponse<UserProfile>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "User must be authenticated to call this function"
      );
    }

    const userId = request.auth.uid;
    const profileData = request.data as UpdateProfileData;

    try {
      logger.info(`Updating user profile for userId: ${userId}`);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const userData: Record<string, any> = {
        ...profileData,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      const userRef = db.collection("users").doc(userId);
      const userDoc = await userRef.get();

      if (!userDoc.exists) {
        userData.createdAt = admin.firestore.FieldValue.serverTimestamp();
      }

      await userRef.set(userData, {merge: true});

      logger.info(`User profile updated for userId: ${userId}`);

      return {
        success: true,
        message: "Profile updated successfully",
        data: userData as UserProfile,
      };
    } catch (error) {
      logger.error("Error updating user profile:", error);
      throw new HttpsError("internal", "Failed to update user profile", error);
    }
  }
);

// ─── Account Deletion Functions ───────────────────────────────────────────────

export const scheduleAccountDeletion = onCall(
  async (request): Promise<ApiResponse<{deletionDate: string}>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "User must be authenticated to call this function"
      );
    }

    const userId = request.auth.uid;

    try {
      logger.info(`Scheduling account deletion for userId: ${userId}`);

      const now = new Date();
      const deletionDate = new Date(now);
      deletionDate.setDate(deletionDate.getDate() + 30);
      const deletionDateISO = deletionDate.toISOString().split("T")[0];

      await db.collection("users").doc(userId).set({
        deletionStatus: DELETION_STATUS.SCHEDULED_FOR_DELETION,
        deletionScheduledAt: admin.firestore.FieldValue.serverTimestamp(),
        deletionExecutionDate: deletionDateISO,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, {merge: true});

      logger.info(
        `Account deletion scheduled for userId: ${userId}, ` +
        `deletionDate: ${deletionDateISO}`
      );

      return {
        success: true,
        message:
          `Account deletion scheduled for ${deletionDateISO}. ` +
          "You have 30 days to cancel.",
        data: {deletionDate: deletionDateISO},
      };
    } catch (error) {
      logger.error("Error scheduling account deletion:", error);
      throw new HttpsError(
        "internal",
        "Failed to schedule account deletion",
        error
      );
    }
  }
);

export const cancelAccountDeletion = onCall(
  async (request): Promise<ApiResponse<null>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated",
        "User must be authenticated to call this function"
      );
    }

    const userId = request.auth.uid;

    try {
      logger.info(`Cancelling account deletion for userId: ${userId}`);

      const userDoc = await db.collection("users").doc(userId).get();

      if (!userDoc.exists) {
        throw new HttpsError("not-found", "User not found");
      }

      const userData = userDoc.data();

      if (
        !userData ||
        userData.deletionStatus !== DELETION_STATUS.SCHEDULED_FOR_DELETION
      ) {
        throw new HttpsError(
          "failed-precondition",
          "Account is not scheduled for deletion"
        );
      }

      await db.collection("users").doc(userId).update({
        deletionStatus: DELETION_STATUS.ACTIVE,
        deletionScheduledAt: admin.firestore.FieldValue.delete(),
        deletionExecutionDate: admin.firestore.FieldValue.delete(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      logger.info(`Account deletion cancelled for userId: ${userId}`);

      return {
        success: true,
        message:
          "Account deletion cancelled successfully. " +
          "Your account is now active.",
        data: null,
      };
    } catch (error) {
      logger.error("Error cancelling account deletion:", error);
      throw new HttpsError(
        "internal",
        "Failed to cancel account deletion",
        error
      );
    }
  }
);

// ─── Command Management Functions ─────────────────────────────────────────────

/**
 * Create a new command for the user
 */
export const createCommand = onCall(
  async (request): Promise<ApiResponse<Command>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated", "User must be authenticated"
      );
    }

    const userId = request.auth.uid;
    const data = request.data as CreateCommandData;

    try {
      logger.info(`Creating command for userId: ${userId}`, {label: data.label});

      // Validate required fields
      if (!data.label || !data.normalizedIntentKey || !data.actionType) {
        throw new HttpsError(
          "invalid-argument",
          "label, normalizedIntentKey, and actionType are required"
        );
      }

      const commandRef = db
        .collection("users")
        .doc(userId)
        .collection("commands")
        .doc();

      const command: Omit<Command, "commandId"> & {commandId: string} = {
        commandId: commandRef.id,
        label: data.label,
        description: data.description || "",
        normalizedIntentKey: data.normalizedIntentKey,
        samplePhraseDescription: data.samplePhraseDescription || "",
        enabled: true,
        actionType: data.actionType,
        actionConfig: data.actionConfig || {
          actionType: data.actionType,
          provider: "local",
        },
        fallbackBehavior: data.fallbackBehavior || "parent_confirm",
        confidenceThresholdOverride: data.confidenceThresholdOverride,
        sampleCount: 0,
        iconName: data.iconName || "star",
        color: data.color || "#4ECDC4",
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      await commandRef.set(command);

      logger.info(
        `Command created: ${commandRef.id} for userId: ${userId}`
      );

      return {
        success: true,
        message: "Command created successfully",
        data: command,
      };
    } catch (error) {
      logger.error("Error creating command:", error);
      if (error instanceof HttpsError) throw error;
      throw new HttpsError("internal", "Failed to create command", error);
    }
  }
);

/**
 * Update an existing command
 */
export const updateCommand = onCall(
  async (request): Promise<ApiResponse<Partial<Command>>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated", "User must be authenticated"
      );
    }

    const userId = request.auth.uid;
    const data = request.data as UpdateCommandData;

    try {
      if (!data.commandId) {
        throw new HttpsError(
          "invalid-argument", "commandId is required"
        );
      }

      logger.info(
        `Updating command ${data.commandId} for userId: ${userId}`
      );

      const commandRef = db
        .collection("users")
        .doc(userId)
        .collection("commands")
        .doc(data.commandId);

      const commandDoc = await commandRef.get();
      if (!commandDoc.exists) {
        throw new HttpsError("not-found", "Command not found");
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const updateData: Record<string, any> = {
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      // Only include provided fields
      if (data.label !== undefined) updateData.label = data.label;
      if (data.description !== undefined) {
        updateData.description = data.description;
      }
      if (data.samplePhraseDescription !== undefined) {
        updateData.samplePhraseDescription = data.samplePhraseDescription;
      }
      if (data.enabled !== undefined) updateData.enabled = data.enabled;
      if (data.actionType !== undefined) {
        updateData.actionType = data.actionType;
      }
      if (data.actionConfig !== undefined) {
        updateData.actionConfig = data.actionConfig;
      }
      if (data.fallbackBehavior !== undefined) {
        updateData.fallbackBehavior = data.fallbackBehavior;
      }
      if (data.confidenceThresholdOverride !== undefined) {
        updateData.confidenceThresholdOverride =
          data.confidenceThresholdOverride;
      }
      if (data.iconName !== undefined) updateData.iconName = data.iconName;
      if (data.color !== undefined) updateData.color = data.color;

      await commandRef.update(updateData);

      return {
        success: true,
        message: "Command updated successfully",
        data: updateData,
      };
    } catch (error) {
      logger.error("Error updating command:", error);
      if (error instanceof HttpsError) throw error;
      throw new HttpsError("internal", "Failed to update command", error);
    }
  }
);

/**
 * Delete a command and its samples
 */
export const deleteCommand = onCall(
  async (request): Promise<ApiResponse<null>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated", "User must be authenticated"
      );
    }

    const userId = request.auth.uid;
    const {commandId} = request.data as {commandId: string};

    try {
      if (!commandId) {
        throw new HttpsError(
          "invalid-argument", "commandId is required"
        );
      }

      logger.info(
        `Deleting command ${commandId} for userId: ${userId}`
      );

      const commandRef = db
        .collection("users")
        .doc(userId)
        .collection("commands")
        .doc(commandId);

      // Delete samples subcollection
      const samplesSnapshot = await commandRef
        .collection("samples")
        .get();

      const batch = db.batch();
      samplesSnapshot.forEach((doc) => {
        batch.delete(doc.ref);
      });
      batch.delete(commandRef);
      await batch.commit();

      logger.info(
        `Command ${commandId} and ${samplesSnapshot.size} samples deleted`
      );

      return {
        success: true,
        message: "Command deleted successfully",
        data: null,
      };
    } catch (error) {
      logger.error("Error deleting command:", error);
      if (error instanceof HttpsError) throw error;
      throw new HttpsError("internal", "Failed to delete command", error);
    }
  }
);

/**
 * Get all commands for the user
 */
export const getCommands = onCall(
  async (request): Promise<ApiResponse<Command[]>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated", "User must be authenticated"
      );
    }

    const userId = request.auth.uid;

    try {
      logger.info(`Fetching commands for userId: ${userId}`);

      const snapshot = await db
        .collection("users")
        .doc(userId)
        .collection("commands")
        .orderBy("createdAt", "desc")
        .get();

      const commands: Command[] = snapshot.docs.map((doc) => ({
        ...doc.data(),
        commandId: doc.id,
      })) as Command[];

      return {
        success: true,
        message: `Found ${commands.length} commands`,
        data: commands,
      };
    } catch (error) {
      logger.error("Error fetching commands:", error);
      throw new HttpsError("internal", "Failed to fetch commands", error);
    }
  }
);

// ─── Sample Management Functions ──────────────────────────────────────────────

/**
 * Add a voice sample to a command
 */
export const addSample = onCall(
  async (request): Promise<ApiResponse<CommandSample>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated", "User must be authenticated"
      );
    }

    const userId = request.auth.uid;
    const data = request.data as CreateSampleData;

    try {
      if (!data.commandId) {
        throw new HttpsError(
          "invalid-argument", "commandId is required"
        );
      }

      logger.info(
        `Adding sample to command ${data.commandId} for userId: ${userId}`
      );

      // Verify command exists
      const commandRef = db
        .collection("users")
        .doc(userId)
        .collection("commands")
        .doc(data.commandId);

      const commandDoc = await commandRef.get();
      if (!commandDoc.exists) {
        throw new HttpsError("not-found", "Command not found");
      }

      const sampleRef = commandRef.collection("samples").doc();

      const sample: CommandSample = {
        sampleId: sampleRef.id,
        commandId: data.commandId,
        audioFileUrl: data.audioFileUrl,
        storagePath: data.storagePath,
        durationMs: data.durationMs,
        transcriptOrParentLabel: data.transcriptOrParentLabel,
        recordingSource: data.recordingSource || "app",
        noiseFlag: data.noiseFlag || false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      await sampleRef.set(sample);

      // Increment sample count on command
      await commandRef.update({
        sampleCount: admin.firestore.FieldValue.increment(1),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      logger.info(
        `Sample ${sampleRef.id} added to command ${data.commandId}`
      );

      return {
        success: true,
        message: "Sample added successfully",
        data: sample,
      };
    } catch (error) {
      logger.error("Error adding sample:", error);
      if (error instanceof HttpsError) throw error;
      throw new HttpsError("internal", "Failed to add sample", error);
    }
  }
);

/**
 * Delete a voice sample
 */
export const deleteSample = onCall(
  async (request): Promise<ApiResponse<null>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated", "User must be authenticated"
      );
    }

    const userId = request.auth.uid;
    const {commandId, sampleId} = request.data as {
      commandId: string;
      sampleId: string;
    };

    try {
      if (!commandId || !sampleId) {
        throw new HttpsError(
          "invalid-argument", "commandId and sampleId are required"
        );
      }

      const commandRef = db
        .collection("users")
        .doc(userId)
        .collection("commands")
        .doc(commandId);

      const sampleRef = commandRef.collection("samples").doc(sampleId);
      const sampleDoc = await sampleRef.get();

      if (!sampleDoc.exists) {
        throw new HttpsError("not-found", "Sample not found");
      }

      await sampleRef.delete();

      // Decrement sample count on command
      await commandRef.update({
        sampleCount: admin.firestore.FieldValue.increment(-1),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return {
        success: true,
        message: "Sample deleted successfully",
        data: null,
      };
    } catch (error) {
      logger.error("Error deleting sample:", error);
      if (error instanceof HttpsError) throw error;
      throw new HttpsError("internal", "Failed to delete sample", error);
    }
  }
);

/**
 * Get all samples for a command
 */
export const getSamples = onCall(
  async (request): Promise<ApiResponse<CommandSample[]>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated", "User must be authenticated"
      );
    }

    const userId = request.auth.uid;
    const {commandId} = request.data as {commandId: string};

    try {
      if (!commandId) {
        throw new HttpsError(
          "invalid-argument", "commandId is required"
        );
      }

      const snapshot = await db
        .collection("users")
        .doc(userId)
        .collection("commands")
        .doc(commandId)
        .collection("samples")
        .orderBy("createdAt", "desc")
        .get();

      const samples: CommandSample[] = snapshot.docs.map((doc) => ({
        ...doc.data(),
        sampleId: doc.id,
      })) as CommandSample[];

      return {
        success: true,
        message: `Found ${samples.length} samples`,
        data: samples,
      };
    } catch (error) {
      logger.error("Error fetching samples:", error);
      throw new HttpsError("internal", "Failed to fetch samples", error);
    }
  }
);

// ─── Recognition & Activity Functions ─────────────────────────────────────────

/**
 * Log a recognition event
 */
export const logRecognitionEvent = onCall(
  async (request): Promise<ApiResponse<RecognitionEvent>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated", "User must be authenticated"
      );
    }

    const userId = request.auth.uid;
    const data = request.data as Omit<RecognitionEvent, "eventId" | "createdAt">;

    try {
      logger.info(`Logging recognition event for userId: ${userId}`);

      const eventRef = db
        .collection("users")
        .doc(userId)
        .collection("recognitionEvents")
        .doc();

      const event: RecognitionEvent = {
        eventId: eventRef.id,
        inputSource: data.inputSource || "live",
        predictedCommandId: data.predictedCommandId || null,
        predictedCommandLabel: data.predictedCommandLabel || "",
        rankedMatches: data.rankedMatches || [],
        confidenceScore: data.confidenceScore || 0,
        status: data.status || "no_match",
        actionExecutionId: data.actionExecutionId,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      await eventRef.set(event);

      return {
        success: true,
        message: "Recognition event logged",
        data: event,
      };
    } catch (error) {
      logger.error("Error logging recognition event:", error);
      throw new HttpsError(
        "internal", "Failed to log recognition event", error
      );
    }
  }
);

/**
 * Get recent recognition events (activity log)
 */
export const getRecognitionEvents = onCall(
  async (request): Promise<ApiResponse<RecognitionEvent[]>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated", "User must be authenticated"
      );
    }

    const userId = request.auth.uid;
    const {limit: queryLimit} = request.data as {limit?: number} || {};

    try {
      const snapshot = await db
        .collection("users")
        .doc(userId)
        .collection("recognitionEvents")
        .orderBy("createdAt", "desc")
        .limit(queryLimit || 50)
        .get();

      const events: RecognitionEvent[] = snapshot.docs.map((doc) => ({
        ...doc.data(),
        eventId: doc.id,
      })) as RecognitionEvent[];

      return {
        success: true,
        message: `Found ${events.length} events`,
        data: events,
      };
    } catch (error) {
      logger.error("Error fetching recognition events:", error);
      throw new HttpsError(
        "internal", "Failed to fetch recognition events", error
      );
    }
  }
);

// ─── Dashboard Stats Function ─────────────────────────────────────────────────

/**
 * Get dashboard statistics
 */
export const getDashboardStats = onCall(
  async (request): Promise<ApiResponse<DashboardStats>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated", "User must be authenticated"
      );
    }

    const userId = request.auth.uid;

    try {
      logger.info(`Fetching dashboard stats for userId: ${userId}`);

      // Fetch commands
      const commandsSnapshot = await db
        .collection("users")
        .doc(userId)
        .collection("commands")
        .get();

      const commands = commandsSnapshot.docs.map((doc) => doc.data());
      const totalCommands = commands.length;
      const activeCommands = commands.filter((c) => c.enabled).length;
      const totalSamples = commands.reduce(
        (sum, c) => sum + (c.sampleCount || 0), 0
      );

      // Fetch recent recognition events
      const eventsSnapshot = await db
        .collection("users")
        .doc(userId)
        .collection("recognitionEvents")
        .orderBy("createdAt", "desc")
        .limit(10)
        .get();

      const recentRecognitions: RecognitionEvent[] = eventsSnapshot.docs.map(
        (doc) => ({...doc.data(), eventId: doc.id}) as RecognitionEvent
      );

      // Count total and successful recognitions
      const allEventsSnapshot = await db
        .collection("users")
        .doc(userId)
        .collection("recognitionEvents")
        .get();

      const totalRecognitions = allEventsSnapshot.size;
      const successfulRecognitions = allEventsSnapshot.docs.filter(
        (doc) => {
          const data = doc.data();
          return data.status === "matched" ||
            data.status === "action_succeeded";
        }
      ).length;

      // Fetch user profile for setup progress
      const userDoc = await db.collection("users").doc(userId).get();
      const userData = userDoc.data() || {};

      const setupProgress: SetupProgress = {
        profileComplete: userData.status === "active",
        firstCommandCreated: totalCommands > 0,
        firstSampleRecorded: totalSamples > 0,
        firstRecognitionAttempted: totalRecognitions > 0,
        microphonePermitted:
          userData.microphonePermissionGranted || false,
        totalSteps: 5,
        completedSteps: [
          userData.status === "active",
          totalCommands > 0,
          totalSamples > 0,
          totalRecognitions > 0,
          userData.microphonePermissionGranted || false,
        ].filter(Boolean).length,
      };

      const stats: DashboardStats = {
        totalCommands,
        activeCommands,
        totalSamples,
        totalRecognitions,
        successfulRecognitions,
        recentRecognitions,
        setupProgress,
      };

      return {
        success: true,
        message: "Dashboard stats retrieved",
        data: stats,
      };
    } catch (error) {
      logger.error("Error fetching dashboard stats:", error);
      throw new HttpsError(
        "internal", "Failed to fetch dashboard stats", error
      );
    }
  }
);

// ─── Household Settings Functions ─────────────────────────────────────────────

/**
 * Get household settings
 */
export const getHouseholdSettings = onCall(
  async (request): Promise<ApiResponse<HouseholdSettings | null>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated", "User must be authenticated"
      );
    }

    const userId = request.auth.uid;

    try {
      const settingsDoc = await db
        .collection("users")
        .doc(userId)
        .collection("settings")
        .doc("household")
        .get();

      if (!settingsDoc.exists) {
        return {
          success: true,
          message: "No settings found, using defaults",
          data: null,
        };
      }

      return {
        success: true,
        message: "Settings retrieved",
        data: settingsDoc.data() as HouseholdSettings,
      };
    } catch (error) {
      logger.error("Error fetching settings:", error);
      throw new HttpsError(
        "internal", "Failed to fetch settings", error
      );
    }
  }
);

/**
 * Update household settings
 */
export const updateHouseholdSettings = onCall(
  async (request): Promise<ApiResponse<HouseholdSettings>> => {
    if (!request.auth) {
      throw new HttpsError(
        "unauthenticated", "User must be authenticated"
      );
    }

    const userId = request.auth.uid;
    const data = request.data as Partial<HouseholdSettings>;

    try {
      const settingsRef = db
        .collection("users")
        .doc(userId)
        .collection("settings")
        .doc("household");

      const settingsDoc = await settingsRef.get();

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const settingsData: Record<string, any> = {
        ...data,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      };

      if (!settingsDoc.exists) {
        settingsData.createdAt =
          admin.firestore.FieldValue.serverTimestamp();
        // Set defaults for new settings
        settingsData.preferredListeningMode =
          data.preferredListeningMode || "tap_to_listen";
        settingsData.defaultConfidenceThreshold =
          data.defaultConfidenceThreshold || 0.7;
        settingsData.lowConfidenceBehavior =
          data.lowConfidenceBehavior || "parent_confirm";
        settingsData.audioRetentionPreference =
          data.audioRetentionPreference || "minimal";
        settingsData.allowCloudProcessing =
          data.allowCloudProcessing ?? false;
        settingsData.analyticsOptIn =
          data.analyticsOptIn ?? true;
      }

      await settingsRef.set(settingsData, {merge: true});

      return {
        success: true,
        message: "Settings updated successfully",
        data: settingsData as HouseholdSettings,
      };
    } catch (error) {
      logger.error("Error updating settings:", error);
      throw new HttpsError(
        "internal", "Failed to update settings", error
      );
    }
  }
);
