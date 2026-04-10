export type TransactionCategory = 'Income' | 'Outcome';

export interface Transaction {
  id: string;
  date: string; // ISO format: YYYY-MM-DD
  description: string;
  amount: number;
  category: TransactionCategory;
  paidBy: string;
  splitWith: string; // Comma separated for simplicity, or we can use JSON array. Let's use string.
  synced: boolean;
}
