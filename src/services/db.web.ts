import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Participant {
  id: number;
  name: string;
  share: number;
  isStakeholder: number; // 1 for true, 0 for false
}

export interface Entry {
  id: number;
  date: string;
  type: string; // 'Income' or 'Outcome'
  category: string;
  description: string;
  amount: number;
  paidBy: string;
  split: string; // E.g., '50/50', 'Individual'
  status: string; // 'pending' or 'synced'
}

const ENTRIES_KEY = '@expenses_entries';
const PARTICIPANTS_KEY = '@expenses_participants';

export const initDb = async () => {
  try {
    const entries = await AsyncStorage.getItem(ENTRIES_KEY);
    if (!entries) {
      await AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify([]));
    }
    const participants = await AsyncStorage.getItem(PARTICIPANTS_KEY);
    if (!participants) {
      await AsyncStorage.setItem(PARTICIPANTS_KEY, JSON.stringify([]));
    }
  } catch (e) {
    console.error("Failed to init AsyncStorage", e);
  }
};

export const addEntry = async (entry: Omit<Entry, 'id' | 'status'>) => {
  try {
    const data = await AsyncStorage.getItem(ENTRIES_KEY);
    const entries: Entry[] = data ? JSON.parse(data) : [];
    
    const newEntry: Entry = {
      ...entry,
      id: Date.now(),
      status: 'pending'
    };
    
    entries.push(newEntry);
    await AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
  } catch (e) {
    console.error("Failed to add entry", e);
  }
};

export const getEntries = async (): Promise<Entry[]> => {
  try {
    const data = await AsyncStorage.getItem(ENTRIES_KEY);
    const entries: Entry[] = data ? JSON.parse(data) : [];
    // Emulating SQLite ORDER BY date DESC
    return entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  } catch (e) {
    console.error("Failed to get entries", e);
    return [];
  }
};

export const getPendingEntries = async (): Promise<Entry[]> => {
  try {
    const data = await AsyncStorage.getItem(ENTRIES_KEY);
    const entries: Entry[] = data ? JSON.parse(data) : [];
    return entries
      .filter(e => e.status === 'pending')
      // Emulating SQLite ORDER BY date ASC
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()); 
  } catch (e) {
    console.error("Failed to get pending entries", e);
    return [];
  }
};

export const markAsSynced = async (ids: number[]) => {
  if (ids.length === 0) return;
  try {
    const data = await AsyncStorage.getItem(ENTRIES_KEY);
    let entries: Entry[] = data ? JSON.parse(data) : [];
    
    entries = entries.map(e => {
      if (ids.includes(e.id)) {
        return { ...e, status: 'synced' };
      }
      return e;
    });
    
    await AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
  } catch (e) {
    console.error("Failed to mark as synced", e);
  }
};

export const getParticipants = async (): Promise<Participant[]> => {
  try {
    const data = await AsyncStorage.getItem(PARTICIPANTS_KEY);
    const participants: Participant[] = data ? JSON.parse(data) : [];
    // Emulating SQLite ORDER BY id ASC
    return participants.sort((a, b) => a.id - b.id);
  } catch (e) {
    console.error("Failed to get participants", e);
    return [];
  }
};

export const addParticipant = async (name: string, share: number, isStakeholder: number = 1) => {
  try {
    const data = await AsyncStorage.getItem(PARTICIPANTS_KEY);
    const participants: Participant[] = data ? JSON.parse(data) : [];
    
    const newParticipant: Participant = {
      id: Date.now(),
      name,
      share,
      isStakeholder
    };
    
    participants.push(newParticipant);
    await AsyncStorage.setItem(PARTICIPANTS_KEY, JSON.stringify(participants));
  } catch (e) {
    console.error("Failed to add participant", e);
  }
};

export const removeParticipant = async (id: number) => {
  try {
    const data = await AsyncStorage.getItem(PARTICIPANTS_KEY);
    let participants: Participant[] = data ? JSON.parse(data) : [];
    
    participants = participants.filter(p => p.id !== id);
    await AsyncStorage.setItem(PARTICIPANTS_KEY, JSON.stringify(participants));
  } catch (e) {
    console.error("Failed to remove participant", e);
  }
};

export const updateParticipantShare = async (id: number, share: number) => {
  try {
    const data = await AsyncStorage.getItem(PARTICIPANTS_KEY);
    let participants: Participant[] = data ? JSON.parse(data) : [];
    
    participants = participants.map(p => {
      if (p.id === id) {
        return { ...p, share };
      }
      return p;
    });
    
    await AsyncStorage.setItem(PARTICIPANTS_KEY, JSON.stringify(participants));
  } catch (e) {
    console.error("Failed to update participant share", e);
  }
};

export const deleteEntry = async (id: number) => {
  try {
    const data = await AsyncStorage.getItem(ENTRIES_KEY);
    let entries: Entry[] = data ? JSON.parse(data) : [];
    
    entries = entries.filter(e => e.id !== id);
    await AsyncStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
  } catch (e) {
    console.error("Failed to delete entry", e);
  }
};

export const resetDatabase = async () => {
  try {
    await AsyncStorage.removeItem(ENTRIES_KEY);
    await AsyncStorage.removeItem(PARTICIPANTS_KEY);
    await initDb();
  } catch (e) {
    console.error("Failed to reset DB", e);
  }
};
