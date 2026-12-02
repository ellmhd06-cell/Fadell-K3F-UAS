export type AppMode = 'backoffice' | 'mobile';

export type EmployeeStatus = 'Aktif' | 'Nonaktif';

export type AttendanceStatus = 'Hadir' | 'Terlambat';

export type LeaveType = 'Cuti Tahunan' | 'Sakit' | 'Izin Khusus';

export type LeaveStatus = 'Menunggu' | 'Disetujui' | 'Ditolak';

export type PayrollStatus = 'Draft' | 'Dibayarkan';

export type NotificationType = 'leave_approved' | 'leave_rejected' | 'payroll_paid';

export type WorkDayName = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu' | 'Minggu';

export interface Position {
  id: string;
  ownerUid: string;
  title: string;
  department: string;
  defaultDailyRate: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkSchedule {
  id: string;
  ownerUid: string;
  activeDays: WorkDayName[];
  clockInTime: string; // HH:mm
  clockOutTime: string; // HH:mm
  lateToleranceMinutes: number;
  updatedAt?: unknown;
}

export interface Employee {
  id: string;
  ownerUid: string;
  employeeCode: string;
  fullName: string;
  email: string;
  essPassword: string;
  positionId: string;
  positionTitle: string;
  department: string;
  dailyRate: number;
  phone: string;
  joinDate: string; // DD-MMM-YYYY
  status: EmployeeStatus;
  avatarColor: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttendanceRecord {
  id: string;
  ownerUid: string;
  employeeId: string;
  employeeEmail: string;
  employeeName: string;
  department: string;
  dateKey: string; // YYYY-MM-DD
  displayDate: string; // DD-MMM-YYYY
  clockInTime: string; // HH:mm
  clockOutTime: string; // HH:mm or ''
  clockInPhoto: string;
  clockOutPhoto: string;
  workMinutes: number;
  status: AttendanceStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaveRequest {
  id: string;
  ownerUid: string;
  employeeId: string;
  employeeEmail: string;
  employeeName: string;
  department: string;
  leaveType: LeaveType;
  startDate: string; // DD-MMM-YYYY
  endDate: string; // DD-MMM-YYYY
  totalDays: number;
  reason: string;
  status: LeaveStatus;
  reviewedBy: string;
  reviewNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PayrollRecord {
  id: string;
  ownerUid: string;
  employeeId: string;
  employeeEmail: string;
  employeeName: string;
  positionTitle: string;
  periodStart: string; // DD-MMM-YYYY
  periodEnd: string; // DD-MMM-YYYY
  dailyRate: number;
  daysWorked: number;
  totalPay: number;
  status: PayrollStatus;
  paidAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PushNotification {
  id: string;
  ownerUid: string;
  employeeId: string;
  employeeEmail: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedId: string;
  isRead: boolean;
  createdAt?: unknown;
}
