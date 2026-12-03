import { apiDelete, apiGet, apiPatch, apiPost } from './client';
import type { ListQuery } from './types';

export type UserStatus = 'INVITED' | 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

export interface AdminUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  status: UserStatus;
  departmentId: string | null;
  roles: { id: string; name: string }[];
  lastLoginAt: string | null;
  createdAt: string;
}

export interface UserQuery extends ListQuery {
  status?: UserStatus;
  role?: string;
  departmentId?: string;
}

export interface CreateUserInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  roleIds?: string[];
  departmentId?: string;
}

export interface UpdateUserInput {
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  roleIds?: string[];
  departmentId?: string;
}

export interface Role {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: Permission[];
  _count?: { users: number };
}

export interface Permission {
  id: string;
  name: string;
  description: string | null;
  resource: string;
  action: string;
}

export interface RoleInput {
  name: string;
  description?: string;
  permissions?: string[];
}

export interface Department {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  parentId: string | null;
  isActive: boolean;
  parent?: { id: string; name: string } | null;
  _count?: { children: number };
}

export interface DepartmentQuery extends ListQuery {
  parentId?: string;
}

export interface DepartmentInput {
  name: string;
  code?: string;
  description?: string;
  parentId?: string | null;
  isActive?: boolean;
}

export type AuditAction =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'LOGIN'
  | 'LOGOUT'
  | 'LOGIN_FAILED'
  | 'PASSWORD_CHANGE'
  | 'PASSWORD_RESET'
  | 'TOKEN_REFRESH'
  | 'TWO_FACTOR_ENABLE'
  | 'TWO_FACTOR_DISABLE'
  | 'ROLE_ASSIGN';

export interface AuditLog {
  id: string;
  action: AuditAction;
  entityType: string;
  entityId: string | null;
  actorId: string | null;
  actorType: string;
  changes: unknown;
  createdAt: string;
  actor?: { id: string; firstName: string; lastName: string; email: string } | null;
}

export interface AuditLogQuery extends ListQuery {
  action?: AuditAction;
  entityType?: string;
  actorId?: string;
}

export const usersApi = {
  list: (query?: UserQuery) => apiGet<AdminUser[]>('/users', query),
  get: (id: string) => apiGet<AdminUser>(`/users/${id}`),
  create: (input: CreateUserInput) => apiPost<AdminUser>('/users', input),
  update: (id: string, input: UpdateUserInput) => apiPatch<AdminUser>(`/users/${id}`, input),
  setStatus: (id: string, status: UserStatus) =>
    apiPatch<AdminUser>(`/users/${id}/status`, { status }),
  assignRoles: (id: string, roleIds: string[]) =>
    apiPatch<AdminUser>(`/users/${id}/roles`, { roleIds }),
  remove: (id: string) => apiDelete<{ deleted: boolean; id: string }>(`/users/${id}`),
};

export const rolesApi = {
  list: () => apiGet<Role[]>('/roles'),
  get: (id: string) => apiGet<Role>(`/roles/${id}`),
  listPermissions: () => apiGet<Permission[]>('/roles/permissions'),
  create: (input: RoleInput) => apiPost<Role>('/roles', input),
  update: (id: string, input: Partial<RoleInput>) => apiPatch<Role>(`/roles/${id}`, input),
  remove: (id: string) => apiDelete<{ deleted: boolean; id: string }>(`/roles/${id}`),
};

export const departmentsApi = {
  list: (query?: DepartmentQuery) => apiGet<Department[]>('/departments', query),
  get: (id: string) => apiGet<Department>(`/departments/${id}`),
  create: (input: DepartmentInput) => apiPost<Department>('/departments', input),
  update: (id: string, input: Partial<DepartmentInput>) => apiPatch<Department>(`/departments/${id}`, input),
  remove: (id: string) => apiDelete<{ deleted: boolean; id: string }>(`/departments/${id}`),
};

export const auditLogsApi = {
  list: (query?: AuditLogQuery) => apiGet<AuditLog[]>('/audit-logs', query),
};
