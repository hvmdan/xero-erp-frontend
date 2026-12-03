import { apiDelete, apiGet, apiPatch, apiPost } from './client';
import type { ListQuery } from './types';
import type { Money } from './finance';

export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN';
export type EmployeeStatus = 'PROBATION' | 'ACTIVE' | 'ON_LEAVE' | 'TERMINATED';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'HALF_DAY' | 'LEAVE' | 'HOLIDAY';
export type LeaveType = 'ANNUAL' | 'SICK' | 'UNPAID' | 'MATERNITY' | 'PATERNITY' | 'OTHER';
export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
export type PayrollStatus = 'DRAFT' | 'PROCESSING' | 'APPROVED' | 'PAID' | 'CANCELLED';
export type PayslipStatus = 'DRAFT' | 'PAID';

export interface Employee {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  departmentId: string | null;
  position: string | null;
  employmentType: EmploymentType;
  status: EmployeeStatus;
  hireDate: string;
  terminationDate: string | null;
  salary: Money;
  notes: string | null;
  department?: { id: string; name: string } | null;
}

export interface EmployeeInput {
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  departmentId?: string | null;
  position?: string;
  employmentType?: EmploymentType;
  status?: EmployeeStatus;
  hireDate?: string;
  terminationDate?: string;
  salary?: number;
  notes?: string;
}

export interface EmployeeQuery extends ListQuery {
  status?: EmployeeStatus;
  departmentId?: string;
}

export interface EmployeeRef {
  id: string;
  firstName: string;
  lastName: string;
  employeeNumber: string;
}

export interface Attendance {
  id: string;
  employeeId: string;
  date: string;
  checkIn: string | null;
  checkOut: string | null;
  hoursWorked: Money;
  status: AttendanceStatus;
  notes: string | null;
  employee: EmployeeRef;
}

export interface AttendanceInput {
  employeeId: string;
  date: string;
  checkIn?: string;
  checkOut?: string;
  hoursWorked?: number;
  status?: AttendanceStatus;
  notes?: string;
}

export interface AttendanceQuery extends ListQuery {
  employeeId?: string;
  status?: AttendanceStatus;
  from?: string;
  to?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  days: Money;
  status: RequestStatus;
  reason: string | null;
  createdAt: string;
  employee: EmployeeRef;
}

export interface LeaveInput {
  employeeId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  days?: number;
  reason?: string;
}

export interface LeaveQuery extends ListQuery {
  employeeId?: string;
  status?: RequestStatus;
  type?: LeaveType;
}

export interface Payslip {
  id: string;
  employeeId: string;
  grossPay: Money;
  deductions: Money;
  netPay: Money;
  currency: string;
  status: PayslipStatus;
  employee: EmployeeRef;
}

export interface PayrollRun {
  id: string;
  number: string;
  periodStart: string;
  periodEnd: string;
  status: PayrollStatus;
  grossTotal: Money;
  deductionsTotal: Money;
  netTotal: Money;
  notes: string | null;
  createdAt: string;
  _count?: { payslips: number };
  payslips?: Payslip[];
}

export interface PayrollInput {
  periodStart: string;
  periodEnd: string;
  notes?: string;
}

export interface PayrollQuery extends ListQuery {
  status?: PayrollStatus;
}

export const employeesApi = {
  list: (query?: EmployeeQuery) => apiGet<Employee[]>('/employees', query),
  get: (id: string) => apiGet<Employee>(`/employees/${id}`),
  create: (input: EmployeeInput) => apiPost<Employee>('/employees', input),
  update: (id: string, input: Partial<EmployeeInput>) => apiPatch<Employee>(`/employees/${id}`, input),
  remove: (id: string) => apiDelete<{ deleted: boolean; id: string }>(`/employees/${id}`),
};

export const attendanceApi = {
  list: (query?: AttendanceQuery) => apiGet<Attendance[]>('/attendance', query),
  upsert: (input: AttendanceInput) => apiPost<Attendance>('/attendance', input),
  remove: (id: string) => apiDelete<{ deleted: boolean; id: string }>(`/attendance/${id}`),
};

export const leaveApi = {
  list: (query?: LeaveQuery) => apiGet<LeaveRequest[]>('/leave', query),
  create: (input: LeaveInput) => apiPost<LeaveRequest>('/leave', input),
  approve: (id: string) => apiPost<LeaveRequest>(`/leave/${id}/approve`),
  reject: (id: string) => apiPost<LeaveRequest>(`/leave/${id}/reject`),
  remove: (id: string) => apiDelete<{ deleted: boolean; id: string }>(`/leave/${id}`),
};

export const payrollApi = {
  list: (query?: PayrollQuery) => apiGet<PayrollRun[]>('/payroll-runs', query),
  get: (id: string) => apiGet<PayrollRun>(`/payroll-runs/${id}`),
  create: (input: PayrollInput) => apiPost<PayrollRun>('/payroll-runs', input),
  generate: (id: string) => apiPost<PayrollRun>(`/payroll-runs/${id}/generate`),
  approve: (id: string) => apiPost<PayrollRun>(`/payroll-runs/${id}/approve`),
  pay: (id: string) => apiPost<PayrollRun>(`/payroll-runs/${id}/pay`),
};
