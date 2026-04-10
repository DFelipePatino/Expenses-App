import * as SQLite from 'expo-sqlite';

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

let db: SQLite.SQLiteDatabase | null = null;

export const initDb = async () => {
  if (db) return;
  db = await SQLite.openDatabaseAsync('expenses.db');
  await db.execAsync(
    `CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      paidBy TEXT NOT NULL,
      split TEXT NOT NULL,
      status TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS participants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      share REAL NOT NULL,
      isStakeholder INTEGER DEFAULT 1
    );`
  );

  // Migrate existing tables safely if the column doesn't exist yet
  try {
    const pragmaName = await db.getAllAsync<{name: string}>('PRAGMA table_info(participants);');
    if (!pragmaName.some(col => col.name === 'isStakeholder')) {
      await db.execAsync('ALTER TABLE participants ADD COLUMN isStakeholder INTEGER DEFAULT 1;');
    }
  } catch (e) {
    console.error("Migration error:", e);
  }
};

export const addEntry = async (entry: Omit<Entry, 'id' | 'status'>) => {
  if (!db) await initDb();
  await db!.runAsync(
    `INSERT INTO entries (date, type, category, description, amount, paidBy, split, status) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [entry.date, entry.type, entry.category, entry.description, entry.amount, entry.paidBy, entry.split, 'pending']
  );
};

export const getEntries = async (): Promise<Entry[]> => {
  if (!db) await initDb();
  const allRows = await db!.getAllAsync<Entry>('SELECT * FROM entries ORDER BY date DESC;');
  return allRows;
};

export const getPendingEntries = async (): Promise<Entry[]> => {
  if (!db) await initDb();
  const allRows = await db!.getAllAsync<Entry>("SELECT * FROM entries WHERE status = 'pending' ORDER BY date ASC;");
  return allRows;
};

export const markAsSynced = async (ids: number[]) => {
  if (!db) await initDb();
  if (ids.length === 0) return;
  
  // Expo sqlite runAsync requires simple array mapping for IN clause or we do it iteratively
  for (const id of ids) {
    await db!.runAsync(`UPDATE entries SET status = 'synced' WHERE id = ?`, [id]);
  }
};

export const getParticipants = async (): Promise<Participant[]> => {
  if (!db) await initDb();
  const allRows = await db!.getAllAsync<Participant>('SELECT * FROM participants ORDER BY id ASC;');
  return allRows;
};

export const addParticipant = async (name: string, share: number, isStakeholder: number = 1) => {
  if (!db) await initDb();
  await db!.runAsync(
    `INSERT INTO participants (name, share, isStakeholder) VALUES (?, ?, ?)`,
    [name, share, isStakeholder]
  );
};

export const removeParticipant = async (id: number) => {
  if (!db) await initDb();
  await db!.runAsync(`DELETE FROM participants WHERE id = ?`, [id]);
};

export const updateParticipantShare = async (id: number, share: number) => {
  if (!db) await initDb();
  await db!.runAsync(`UPDATE participants SET share = ? WHERE id = ?`, [share, id]);
};

export const deleteEntry = async (id: number) => {
  if (!db) await initDb();
  await db!.runAsync(`DELETE FROM entries WHERE id = ?`, [id]);
};

export const resetDatabase = async () => {
  if (!db) await initDb();
  await db!.execAsync(`
    DELETE FROM entries;
    DELETE FROM participants;
  `);
};
