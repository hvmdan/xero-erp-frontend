import { apiDelete, apiGet, apiPatch, apiPost } from './client';
import type { ListQuery } from './types';

/** Monetary values are serialized by the backend as decimal strings or numbers. */
export type Money = number | string;

export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';

export interface Account {
  id: string;
  code: string;
  name: string;
  type: AccountType;
  parentId: string | null;
  description: string | null;
  isActive: boolean;
  parent?: { id: string; code: string; name: string } | null;
  _count?: { children: number };
}

export interface AccountQuery extends ListQuery {
  type?: AccountType;
  isActive?: boolean;
}

export interface AccountInput {
  code: string;
  name: string;
  type: AccountType;
  parentId?: string | null;
  description?: string | null;
  isActive?: boolean;
}

export type JournalStatus = 'DRAFT' | 'POSTED' | 'VOID';

export interface JournalLineInput {
  accountId: string;
  debit?: number;
  credit?: number;
  description?: string;
}

export interface JournalLine {
  id: string;
  accountId: string;
  debit: Money;
  credit: Money;
  description?: string | null;
  account?: { id: string; code: string; name: string; type: AccountType };
}

export interface JournalEntry {
  id: string;
  number: string;
  entryDate: string;
  memo: string | null;
  reference: string | null;
  status: JournalStatus;
  postedAt: string | null;
  createdAt: string;
  lines?: JournalLine[];
  _count?: { lines: number };
}

export interface JournalInput {
  entryDate?: string;
  memo?: string;
  reference?: string;
  lines: JournalLineInput[];
}

export interface JournalQuery extends ListQuery {
  status?: JournalStatus;
  from?: string;
  to?: string;
}

export type ExpenseStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'PAID';

export interface Expense {
  id: string;
  number: string;
  category: string | null;
  description: string;
  amount: Money;
  taxAmount: Money;
  accountId: string | null;
  supplierId: string | null;
  status: ExpenseStatus;
  incurredAt: string;
  paidAt: string | null;
  notes: string | null;
  createdAt: string;
}

export interface ExpenseInput {
  category?: string;
  description: string;
  amount: number;
  taxAmount?: number;
  accountId?: string | null;
  supplierId?: string | null;
  incurredAt?: string;
  notes?: string;
}

export interface ExpenseQuery extends ListQuery {
  status?: ExpenseStatus;
  category?: string;
}

export const accountsApi = {
  list: (query?: AccountQuery) => apiGet<Account[]>('/accounts', query),
  tree: () => apiGet<Account[]>('/accounts/tree'),
  get: (id: string) => apiGet<Account>(`/accounts/${id}`),
  create: (input: AccountInput) => apiPost<Account>('/accounts', input),
  update: (id: string, input: Partial<AccountInput>) => apiPatch<Account>(`/accounts/${id}`, input),
  remove: (id: string) => apiDelete<{ deleted: boolean; id: string }>(`/accounts/${id}`),
};

export const journalsApi = {
  list: (query?: JournalQuery) => apiGet<JournalEntry[]>('/journals', query),
  get: (id: string) => apiGet<JournalEntry>(`/journals/${id}`),
  create: (input: JournalInput) => apiPost<JournalEntry>('/journals', input),
  post: (id: string) => apiPost<JournalEntry>(`/journals/${id}/post`),
  void: (id: string) => apiPost<JournalEntry>(`/journals/${id}/void`),
};

export const expensesApi = {
  list: (query?: ExpenseQuery) => apiGet<Expense[]>('/expenses', query),
  get: (id: string) => apiGet<Expense>(`/expenses/${id}`),
  create: (input: ExpenseInput) => apiPost<Expense>('/expenses', input),
  update: (id: string, input: Partial<ExpenseInput>) => apiPatch<Expense>(`/expenses/${id}`, input),
  remove: (id: string) => apiDelete<{ deleted: boolean; id: string }>(`/expenses/${id}`),
  submit: (id: string) => apiPost<Expense>(`/expenses/${id}/submit`),
  approve: (id: string) => apiPost<Expense>(`/expenses/${id}/approve`),
  reject: (id: string) => apiPost<Expense>(`/expenses/${id}/reject`),
  pay: (id: string) => apiPost<Expense>(`/expenses/${id}/pay`),
};
