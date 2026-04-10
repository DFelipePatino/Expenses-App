import NetInfo from '@react-native-community/netinfo';
import { useExpenseStore } from '../store/expenseStore';
import { syncTransactionsToSheet } from './sheetsApi';

let isSyncing = false;

export const startSyncListener = () => {
  return NetInfo.addEventListener(state => {
    if (state.isConnected && state.isInternetReachable) {
      syncPendingTransactions();
    }
  });
};

export const syncPendingTransactions = async () => {
  if (isSyncing) return;
  
  const store = useExpenseStore.getState();
  const pending = store.getPendingSync();
  
  if (pending.length === 0) return;

  isSyncing = true;
  try {
    const success = await syncTransactionsToSheet(pending);
    
    if (success) {
      pending.forEach(tx => store.markAsSynced(tx.id));
    }
  } finally {
    isSyncing = false;
  }
};
