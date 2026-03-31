import React, { createContext, useContext, useState, useCallback } from 'react';
import { useFirebaseFunctions } from '@/hooks/useFirebaseFunctions';
import { useAuth } from '@/context/AuthContext';
import {
  Command,
  CreateCommandData,
  UpdateCommandData,
  CommandSample,
  CreateSampleData,
  DashboardStats,
} from '@my-app/types';

interface CommandsContextType {
  commands: Command[];
  loading: boolean;
  dashboardStats: DashboardStats | null;
  statsLoading: boolean;
  refreshCommands: () => Promise<void>;
  refreshDashboardStats: () => Promise<void>;
  createNewCommand: (data: CreateCommandData) => Promise<Command>;
  updateExistingCommand: (data: UpdateCommandData) => Promise<void>;
  removeCommand: (commandId: string) => Promise<void>;
  toggleCommand: (commandId: string, enabled: boolean) => Promise<void>;
  getSamplesForCommand: (commandId: string) => Promise<CommandSample[]>;
  addSampleToCommand: (data: CreateSampleData) => Promise<CommandSample>;
  removeSample: (commandId: string, sampleId: string) => Promise<void>;
}

const CommandsContext = createContext<CommandsContextType | undefined>(undefined);

export const useCommands = () => {
  const context = useContext(CommandsContext);
  if (!context) {
    throw new Error('useCommands must be used within a CommandsProvider');
  }
  return context;
};

export const CommandsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [commands, setCommands] = useState<Command[]>([]);
  const [loading, setLoading] = useState(false);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const { user } = useAuth();
  const {
    getCommands,
    createCommand,
    updateCommand,
    deleteCommand,
    getSamples,
    addSample,
    deleteSample,
    getDashboardStats,
  } = useFirebaseFunctions();

  const refreshCommands = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const cmds = await getCommands();
      setCommands(cmds);
    } catch (error) {
      console.error('Error fetching commands:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const refreshDashboardStats = useCallback(async () => {
    if (!user) return;
    setStatsLoading(true);
    try {
      const stats = await getDashboardStats();
      setDashboardStats(stats);
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setStatsLoading(false);
    }
  }, [user]);

  const createNewCommand = useCallback(async (data: CreateCommandData): Promise<Command> => {
    const command = await createCommand(data);
    await refreshCommands();
    return command;
  }, [refreshCommands]);

  const updateExistingCommand = useCallback(async (data: UpdateCommandData): Promise<void> => {
    await updateCommand(data);
    await refreshCommands();
  }, [refreshCommands]);

  const removeCommand = useCallback(async (commandId: string): Promise<void> => {
    await deleteCommand(commandId);
    await refreshCommands();
  }, [refreshCommands]);

  const toggleCommand = useCallback(async (commandId: string, enabled: boolean): Promise<void> => {
    await updateCommand({ commandId, enabled });
    setCommands(prev => prev.map(c => c.commandId === commandId ? { ...c, enabled } : c));
  }, []);

  const getSamplesForCommand = useCallback(async (commandId: string): Promise<CommandSample[]> => {
    return await getSamples(commandId);
  }, []);

  const addSampleToCommand = useCallback(async (data: CreateSampleData): Promise<CommandSample> => {
    const sample = await addSample(data);
    await refreshCommands(); // Refresh to get updated sample counts
    return sample;
  }, [refreshCommands]);

  const removeSample = useCallback(async (commandId: string, sampleId: string): Promise<void> => {
    await deleteSample(commandId, sampleId);
    await refreshCommands();
  }, [refreshCommands]);

  return (
    <CommandsContext.Provider
      value={{
        commands,
        loading,
        dashboardStats,
        statsLoading,
        refreshCommands,
        refreshDashboardStats,
        createNewCommand,
        updateExistingCommand,
        removeCommand,
        toggleCommand,
        getSamplesForCommand,
        addSampleToCommand,
        removeSample,
      }}
    >
      {children}
    </CommandsContext.Provider>
  );
};
