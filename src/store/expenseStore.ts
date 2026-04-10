import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Transaction } from '../types';
import * as Crypto from 'expo-crypto';

interface ExpenseState {
  transactions: Transaction[];
  addTransaction: (tx: Omit<Transaction, 'id' | 'synced'>) => void;
  markAsSynced: (id: string) => void;
  updateTransaction: (id: string, updates: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;
  getPendingSync: () => Transaction[];
  totalIncome: () => number;
  totalOutcome: () => number;
}

export const useExpenseStore = create<ExpenseState>()(
  persist(
    (set, get) => ({
      transactions: [],
      addTransaction: (tx) => set((state) => ({
        transactions: [
          ...state.transactions,
          { ...tx, id: Crypto.randomUUID(), synced: false }
        ],
      })),
      markAsSynced: (id) => set((state) => ({
        transactions: state.transactions.map((tx) =>
          tx.id === id ? { ...tx, synced: true } : tx
        ),
      })),
      updateTransaction: (id, updates) => set((state) => ({
        transactions: state.transactions.map((tx) =>
          tx.id === id ? { ...tx, ...updates, synced: false } : tx
        ),
      })),
      deleteTransaction: (id) => set((state) => ({
        transactions: state.transactions.filter((tx) => tx.id !== id),
      })),
      getPendingSync: () => get().transactions.filter((tx) => !tx.synced),
      totalIncome: () =>
        get().transactions
          .filter((tx) => tx.category === 'Income')
          .reduce((sum, tx) => sum + parseFloat(tx.amount.toString()), 0),
      totalOutcome: () =>
        get().transactions
          .filter((tx) => tx.category === 'Outcome')
          .reduce((sum, tx) => sum + parseFloat(tx.amount.toString()), 0),
    }),
    {
      name: 'expense-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
