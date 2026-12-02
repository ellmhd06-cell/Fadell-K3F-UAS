import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  COMPANY_SCOPE,
  db,
  handleFirestoreError,
  OperationType,
} from '../firebase/config';
import {
  AppMode,
  AttendanceRecord,
  Employee,
  LeaveRequest,
  LeaveStatus,
  LeaveType,
  PayrollRecord,
  Position,
  PushNotification,
  WorkDayName,
  WorkSchedule,
} from '../types/hrm';
import {
  calcWorkMinutes,
  countDaysInclusive,
  formatDisplayDate,
  formatTimeHHMM,
  isLateClockIn,
  makeSafeId,
  toDateKey,
} from '../utils/formatters';
import { dispatchPushNotification, requestPushNotificationPermission } from '../utils/pushNotifications';
import { createVerifiedSnapshotPlaceholder } from '../utils/selfie';

interface BackofficeSession {
  isAuthenticated: boolean;
  adminName: string;
  adminEmail: string;
}

interface HRMContextValue {
  dataLoading: boolean;
  appMode: AppMode;
  setAppMode: (mode: AppMode) => void;
  backofficeSession: BackofficeSession;
  essEmployee: Employee | null;
  positions: Position[];
  workSchedule: WorkSchedule | null;
  employees: Employee[];
  attendance: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  payrollRecords: PayrollRecord[];
  notifications: PushNotification[];
  latestBannerNotification: PushNotification | null;
  dismissBannerNotification: () => void;
  pushPermission: NotificationPermission | 'unsupported';
  enablePushNotifications: () => Promise<NotificationPermission | 'unsupported'>;
  loginBackoffice: (email: string, password: string) => { ok: boolean; message?: string };
  logoutBackoffice: () => void;
  loginEmployeeESS: (email: string, password: string) => { ok: boolean; message?: string };
  logoutEmployeeESS: () => void;
  addPosition: (input: { title: string; department: string; defaultDailyRate: number }) => Promise<void>;
  updatePosition: (id: string, input: { title: string; department: string; defaultDailyRate: number }) => Promise<void>;
  deletePosition: (id: string) => Promise<void>;
  updateWorkSchedule: (input: {
    activeDays: WorkDayName[];
    clockInTime: string;
    clockOutTime: string;
    lateToleranceMinutes: number;
  }) => Promise<void>;
  addEmployee: (input: {
    employeeCode: string;
    fullName: string;
    email: string;
    essPassword: string;
    positionId: string;
    dailyRate: number;
    phone: string;
    joinDate: string;
    status: 'Aktif' | 'Nonaktif';
  }) => Promise<void>;
  updateEmployee: (
    id: string,
    input: {
      employeeCode: string;
      fullName: string;
      email: string;
      essPassword: string;
      positionId: string;
      dailyRate: number;
      phone: string;
      joinDate: string;
      status: 'Aktif' | 'Nonaktif';
    }
  ) => Promise<void>;
  deleteEmployee: (id: string) => Promise<void>;
  clockInSelfie: (employee: Employee, photoDataUrl: string) => Promise<AttendanceRecord>;
  clockOutSelfie: (attendanceRecord: AttendanceRecord, photoDataUrl: string) => Promise<void>;
  submitLeaveRequest: (
    employee: Employee,
    input: { leaveType: LeaveType; startDateInput: string; endDateInput: string; reason: string }
  ) => Promise<void>;
  reviewLeaveRequest: (
    leave: LeaveRequest,
    decision: Exclude<LeaveStatus, 'Menunggu'>,
    reviewNote: string,
    reviewerName: string
  ) => Promise<void>;
  saveOrPayPayroll: (
    employee: Employee,
    periodStartDisplay: string,
    periodEndDisplay: string,
    daysWorked: number,
    markAsPaid: boolean
  ) => Promise<void>;
  markNotificationRead: (notificationId: string) => Promise<void>;
}

const HRMContext = createContext<HRMContextValue | null>(null);

const STORAGE_MODE = 'stark_hrm_mode';
const STORAGE_BO = 'stark_hrm_bo_session';
const STORAGE_ESS = 'stark_hrm_ess_emp_id';

const AVATAR_PALETTE = ['#4F46E5', '#0284C7', '#0F766E', '#7C3AED', '#B45309', '#BE123C'];

export const HRMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dataLoading, setDataLoading] = useState(true);

  const [essEmployeeId, setEssEmployeeId] = useState<string | null>(() => localStorage.getItem(STORAGE_ESS));

  const [appMode, setAppModeState] = useState<AppMode>(() => {
    if (localStorage.getItem(STORAGE_ESS)) return 'mobile';
    const saved = localStorage.getItem(STORAGE_MODE);
    return saved === 'backoffice' ? 'backoffice' : 'mobile';
  });

  const [backofficeSession, setBackofficeSession] = useState<BackofficeSession>(() => {
    if (localStorage.getItem(STORAGE_ESS)) {
      localStorage.removeItem(STORAGE_BO);
      return { isAuthenticated: false, adminName: '', adminEmail: '' };
    }
    try {
      const raw = localStorage.getItem(STORAGE_BO);
      if (raw) return JSON.parse(raw) as BackofficeSession;
    } catch {
      // ignore
    }
    return { isAuthenticated: false, adminName: '', adminEmail: '' };
  });

  const [positions, setPositions] = useState<Position[]>([]);
  const [workSchedule, setWorkSchedule] = useState<WorkSchedule | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [payrollRecords, setPayrollRecords] = useState<PayrollRecord[]>([]);
  const [notifications, setNotifications] = useState<PushNotification[]>([]);
  const [latestBannerNotification, setLatestBannerNotification] = useState<PushNotification | null>(null);
  const [pushPermission, setPushPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const seededRef = useRef(false);
  const initialNotifLoadedRef = useRef(false);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());

  const setAppMode = useCallback(
    (mode: AppMode) => {
      // Karyawan yang sedang aktif login tidak diizinkan berpindah ke mode Backoffice Admin
      if (essEmployeeId && mode === 'backoffice') {
        setAppModeState('mobile');
        localStorage.setItem(STORAGE_MODE, 'mobile');
        return;
      }
      setAppModeState(mode);
      localStorage.setItem(STORAGE_MODE, mode);
    },
    [essEmployeeId]
  );

  const essEmployee = useMemo(
    () => (essEmployeeId ? employees.find((e) => e.id === essEmployeeId) ?? null : null),
    [employees, essEmployeeId]
  );

  const enablePushNotifications = useCallback(async () => {
    const perm = await requestPushNotificationPermission();
    setPushPermission(perm);
    return perm;
  }, []);

  const seedInitialData = useCallback(async () => {
    if (seededRef.current) return;
    seededRef.current = true;

    try {
      const posSnap = await getDocs(
        query(collection(db, 'positions'), where('ownerUid', '==', COMPANY_SCOPE))
      );
      if (!posSnap.empty) return;

      // Batch 1: Deterministic Positions + Work Schedule
      const batch1 = writeBatch(db);
      const posIds = {
        eng: 'pos_eng_stark',
        des: 'pos_des_stark',
        fin: 'pos_fin_stark',
        hr: 'pos_hr_stark',
      };

      const seedPositions: Omit<Position, 'createdAt' | 'updatedAt'>[] = [
        { id: posIds.eng, ownerUid: COMPANY_SCOPE, title: 'Lead Systems Engineer', department: 'Engineering', defaultDailyRate: 550000 },
        { id: posIds.des, ownerUid: COMPANY_SCOPE, title: 'Senior Product Designer', department: 'Product', defaultDailyRate: 450000 },
        { id: posIds.fin, ownerUid: COMPANY_SCOPE, title: 'Financial Analyst', department: 'Finance', defaultDailyRate: 400000 },
        { id: posIds.hr, ownerUid: COMPANY_SCOPE, title: 'People Operations Specialist', department: 'Human Resources', defaultDailyRate: 375000 },
      ];

      for (const p of seedPositions) {
        batch1.set(doc(db, 'positions', p.id), {
          ...p,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      batch1.set(doc(db, 'workSchedule', 'sched_stark'), {
        id: 'sched_stark',
        ownerUid: COMPANY_SCOPE,
        activeDays: ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'],
        clockInTime: '08:00',
        clockOutTime: '17:00',
        lateToleranceMinutes: 15,
        updatedAt: serverTimestamp(),
      });
      await batch1.commit();

      // Batch 2: Demo Employees (each with ESS Email & Password)
      const batch2 = writeBatch(db);
      const today = new Date();
      const y1 = new Date(today);
      y1.setDate(today.getDate() - 1);
      const y2 = new Date(today);
      y2.setDate(today.getDate() - 2);

      const seedEmployees: Omit<Employee, 'createdAt' | 'updatedAt'>[] = [
        {
          id: 'emp_andi_stark',
          ownerUid: COMPANY_SCOPE,
          employeeCode: 'STK-001',
          fullName: 'Andi Wijaya',
          email: 'andi.wijaya@stark.co.id',
          essPassword: 'stark123',
          positionId: posIds.eng,
          positionTitle: 'Lead Systems Engineer',
          department: 'Engineering',
          dailyRate: 550000,
          phone: '0812-8801-1101',
          joinDate: '01-Jan-2026',
          status: 'Aktif',
          avatarColor: '#4F46E5',
        },
        {
          id: 'emp_nadia_stark',
          ownerUid: COMPANY_SCOPE,
          employeeCode: 'STK-002',
          fullName: 'Nadia Kusuma',
          email: 'nadia.kusuma@stark.co.id',
          essPassword: 'stark123',
          positionId: posIds.des,
          positionTitle: 'Senior Product Designer',
          department: 'Product',
          dailyRate: 450000,
          phone: '0812-8801-2202',
          joinDate: '15-Feb-2026',
          status: 'Aktif',
          avatarColor: '#0284C7',
        },
        {
          id: 'emp_raka_stark',
          ownerUid: COMPANY_SCOPE,
          employeeCode: 'STK-003',
          fullName: 'Raka Pratama',
          email: 'raka.pratama@stark.co.id',
          essPassword: 'stark123',
          positionId: posIds.fin,
          positionTitle: 'Financial Analyst',
          department: 'Finance',
          dailyRate: 400000,
          phone: '0813-7702-3303',
          joinDate: '10-Mar-2026',
          status: 'Aktif',
          avatarColor: '#0F766E',
        },
        {
          id: 'emp_sinta_stark',
          ownerUid: COMPANY_SCOPE,
          employeeCode: 'STK-004',
          fullName: 'Sinta Maharani',
          email: 'sinta.maharani@stark.co.id',
          essPassword: 'stark123',
          positionId: posIds.hr,
          positionTitle: 'People Operations Specialist',
          department: 'Human Resources',
          dailyRate: 375000,
          phone: '0811-9904-4404',
          joinDate: '04-Apr-2026',
          status: 'Aktif',
          avatarColor: '#7C3AED',
        },
      ];

      for (const e of seedEmployees) {
        batch2.set(doc(db, 'employees', e.id), {
          ...e,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await batch2.commit();

      // Batch 3: Sample Attendance & Pending Leave Requests
      const batch3 = writeBatch(db);
      const y1Key = toDateKey(y1);
      const y1Disp = formatDisplayDate(y1);
      const y2Key = toDateKey(y2);
      const y2Disp = formatDisplayDate(y2);

      const attSeeds: Omit<AttendanceRecord, 'createdAt' | 'updatedAt'>[] = [
        {
          id: 'att_1_stark',
          ownerUid: COMPANY_SCOPE,
          employeeId: seedEmployees[0].id,
          employeeEmail: seedEmployees[0].email,
          employeeName: seedEmployees[0].fullName,
          department: seedEmployees[0].department,
          dateKey: y1Key,
          displayDate: y1Disp,
          clockInTime: '07:54',
          clockOutTime: '17:06',
          clockInPhoto: createVerifiedSnapshotPlaceholder('Andi Wijaya', `IN · ${y1Disp} 07:54`, '#4F46E5'),
          clockOutPhoto: createVerifiedSnapshotPlaceholder('Andi Wijaya', `OUT · ${y1Disp} 17:06`, '#0F766E'),
          workMinutes: 552,
          status: 'Hadir',
        },
        {
          id: 'att_2_stark',
          ownerUid: COMPANY_SCOPE,
          employeeId: seedEmployees[0].id,
          employeeEmail: seedEmployees[0].email,
          employeeName: seedEmployees[0].fullName,
          department: seedEmployees[0].department,
          dateKey: y2Key,
          displayDate: y2Disp,
          clockInTime: '08:04',
          clockOutTime: '17:12',
          clockInPhoto: createVerifiedSnapshotPlaceholder('Andi Wijaya', `IN · ${y2Disp} 08:04`, '#4F46E5'),
          clockOutPhoto: createVerifiedSnapshotPlaceholder('Andi Wijaya', `OUT · ${y2Disp} 17:12`, '#0F766E'),
          workMinutes: 548,
          status: 'Hadir',
        },
        {
          id: 'att_3_stark',
          ownerUid: COMPANY_SCOPE,
          employeeId: seedEmployees[1].id,
          employeeEmail: seedEmployees[1].email,
          employeeName: seedEmployees[1].fullName,
          department: seedEmployees[1].department,
          dateKey: y1Key,
          displayDate: y1Disp,
          clockInTime: '08:22',
          clockOutTime: '17:15',
          clockInPhoto: createVerifiedSnapshotPlaceholder('Nadia Kusuma', `IN · ${y1Disp} 08:22`, '#0284C7'),
          clockOutPhoto: createVerifiedSnapshotPlaceholder('Nadia Kusuma', `OUT · ${y1Disp} 17:15`, '#0F766E'),
          workMinutes: 533,
          status: 'Terlambat',
        },
      ];

      for (const a of attSeeds) {
        batch3.set(doc(db, 'attendance', a.id), {
          ...a,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const nextWeekStart = new Date(today);
      nextWeekStart.setDate(today.getDate() + 3);
      const nextWeekEnd = new Date(today);
      nextWeekEnd.setDate(today.getDate() + 4);

      const leaveSeeds: Omit<LeaveRequest, 'createdAt' | 'updatedAt'>[] = [
        {
          id: 'lv_1_stark',
          ownerUid: COMPANY_SCOPE,
          employeeId: seedEmployees[1].id,
          employeeEmail: seedEmployees[1].email,
          employeeName: seedEmployees[1].fullName,
          department: seedEmployees[1].department,
          leaveType: 'Cuti Tahunan',
          startDate: formatDisplayDate(nextWeekStart),
          endDate: formatDisplayDate(nextWeekEnd),
          totalDays: 2,
          reason: 'Keperluan keluarga di Bandung.',
          status: 'Menunggu',
          reviewedBy: '',
          reviewNote: '',
        },
        {
          id: 'lv_2_stark',
          ownerUid: COMPANY_SCOPE,
          employeeId: seedEmployees[2].id,
          employeeEmail: seedEmployees[2].email,
          employeeName: seedEmployees[2].fullName,
          department: seedEmployees[2].department,
          leaveType: 'Izin Khusus',
          startDate: formatDisplayDate(nextWeekStart),
          endDate: formatDisplayDate(nextWeekStart),
          totalDays: 1,
          reason: 'Pengurusan dokumen administrasi bank.',
          status: 'Menunggu',
          reviewedBy: '',
          reviewNote: '',
        },
      ];

      for (const l of leaveSeeds) {
        batch3.set(doc(db, 'leaveRequests', l.id), {
          ...l,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch3.commit();
    } catch (err) {
      seededRef.current = false;
      handleFirestoreError(err, OperationType.WRITE, 'seedInitialData');
    }
  }, []);

  useEffect(() => {
    setDataLoading(true);
    let active = true;

    void seedInitialData().finally(() => {
      if (active) setDataLoading(false);
    });

    const companyQuery = (colName: string) =>
      query(collection(db, colName), where('ownerUid', '==', COMPANY_SCOPE));

    const unsubPositions = onSnapshot(
      companyQuery('positions'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Position);
        list.sort((a, b) => a.title.localeCompare(b.title));
        setPositions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'positions')
    );

    const unsubSchedule = onSnapshot(
      companyQuery('workSchedule'),
      (snap) => {
        const first = snap.docs[0]?.data() as WorkSchedule | undefined;
        setWorkSchedule(first ?? null);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'workSchedule')
    );

    const unsubEmployees = onSnapshot(
      companyQuery('employees'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Employee);
        list.sort((a, b) => a.employeeCode.localeCompare(b.employeeCode));
        setEmployees(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'employees')
    );

    const unsubAttendance = onSnapshot(
      companyQuery('attendance'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as AttendanceRecord);
        list.sort((a, b) => {
          if (a.dateKey !== b.dateKey) return b.dateKey.localeCompare(a.dateKey);
          return b.clockInTime.localeCompare(a.clockInTime);
        });
        setAttendance(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'attendance')
    );

    const unsubLeaves = onSnapshot(
      companyQuery('leaveRequests'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as LeaveRequest);
        list.sort((a, b) => {
          if (a.status === 'Menunggu' && b.status !== 'Menunggu') return -1;
          if (a.status !== 'Menunggu' && b.status === 'Menunggu') return 1;
          return b.id.localeCompare(a.id);
        });
        setLeaveRequests(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'leaveRequests')
    );

    const unsubPayroll = onSnapshot(
      companyQuery('payrollRecords'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as PayrollRecord);
        list.sort((a, b) => b.id.localeCompare(a.id));
        setPayrollRecords(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'payrollRecords')
    );

    const unsubNotifications = onSnapshot(
      companyQuery('notifications'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as PushNotification);
        list.sort((a, b) => b.id.localeCompare(a.id));
        setNotifications(list);

        if (!initialNotifLoadedRef.current) {
          list.forEach((item) => seenNotifIdsRef.current.add(item.id));
          initialNotifLoadedRef.current = true;
          return;
        }

        for (const item of list) {
          if (!seenNotifIdsRef.current.has(item.id)) {
            seenNotifIdsRef.current.add(item.id);
            if (!item.isRead) {
              const targetMatches = !essEmployeeId || item.employeeId === essEmployeeId;
              if (targetMatches) {
                setLatestBannerNotification(item);
                void dispatchPushNotification(item.title, item.message);
              }
            }
          }
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    return () => {
      active = false;
      unsubPositions();
      unsubSchedule();
      unsubEmployees();
      unsubAttendance();
      unsubLeaves();
      unsubPayroll();
      unsubNotifications();
    };
  }, [seedInitialData, essEmployeeId]);

  const loginBackoffice = useCallback(
    (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      const isEmployeeAccount = employees.some((e) => e.email.toLowerCase() === cleanEmail);
      const validDemoAdmin = cleanEmail === 'admin@stark.co.id' && password === 'starkadmin';

      if (isEmployeeAccount && !validDemoAdmin) {
        return {
          ok: false,
          message: 'Akses ditolak. Akun karyawan tidak dapat digunakan untuk masuk ke Backoffice Admin.',
        };
      }

      if (!validDemoAdmin) {
        return {
          ok: false,
          message: 'Email atau kata sandi Backoffice tidak sesuai. Hanya Administrator yang dapat masuk.',
        };
      }

      // Pastikan sesi karyawan dibersihkan saat admin login
      setEssEmployeeId(null);
      localStorage.removeItem(STORAGE_ESS);

      const session: BackofficeSession = {
        isAuthenticated: true,
        adminName: 'HR Manager STARK',
        adminEmail: cleanEmail,
      };
      setBackofficeSession(session);
      localStorage.setItem(STORAGE_BO, JSON.stringify(session));
      setAppModeState('backoffice');
      localStorage.setItem(STORAGE_MODE, 'backoffice');
      return { ok: true };
    },
    [employees]
  );

  const logoutBackoffice = useCallback(() => {
    const empty = { isAuthenticated: false, adminName: '', adminEmail: '' };
    setBackofficeSession(empty);
    localStorage.removeItem(STORAGE_BO);
  }, []);

  const loginEmployeeESS = useCallback(
    (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      const matched = employees.find((e) => e.email.toLowerCase() === cleanEmail);
      if (!matched) {
        return { ok: false, message: 'Email karyawan tidak terdaftar di database STARK Industries.' };
      }
      if (matched.status !== 'Aktif') {
        return { ok: false, message: 'Akun karyawan berstatus Nonaktif. Hubungi HR di Backoffice.' };
      }
      if (matched.essPassword !== password) {
        return { ok: false, message: 'Kata sandi ESS salah. Periksa pengaturan akun di Backoffice.' };
      }

      // Hapus otomatis sesi admin di perangkat saat karyawan login & kunci mode ke mobile
      setBackofficeSession({ isAuthenticated: false, adminName: '', adminEmail: '' });
      localStorage.removeItem(STORAGE_BO);
      setAppModeState('mobile');
      localStorage.setItem(STORAGE_MODE, 'mobile');

      setEssEmployeeId(matched.id);
      localStorage.setItem(STORAGE_ESS, matched.id);
      void enablePushNotifications();
      return { ok: true };
    },
    [employees, enablePushNotifications]
  );

  const logoutEmployeeESS = useCallback(() => {
    setEssEmployeeId(null);
    localStorage.removeItem(STORAGE_ESS);
    setAppModeState('mobile');
    localStorage.setItem(STORAGE_MODE, 'mobile');
  }, []);

  const addPosition = useCallback(
    async (input: { title: string; department: string; defaultDailyRate: number }) => {
      const id = makeSafeId('pos');
      const path = `positions/${id}`;
      try {
        await setDoc(doc(db, 'positions', id), {
          id,
          ownerUid: COMPANY_SCOPE,
          title: input.title.trim().slice(0, 100),
          department: input.department.trim().slice(0, 80),
          defaultDailyRate: Math.max(0, Math.round(input.defaultDailyRate)),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    []
  );

  const updatePosition = useCallback(
    async (id: string, input: { title: string; department: string; defaultDailyRate: number }) => {
      const path = `positions/${id}`;
      try {
        await updateDoc(doc(db, 'positions', id), {
          title: input.title.trim().slice(0, 100),
          department: input.department.trim().slice(0, 80),
          defaultDailyRate: Math.max(0, Math.round(input.defaultDailyRate)),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    []
  );

  const deletePosition = useCallback(async (id: string) => {
    const path = `positions/${id}`;
    try {
      await deleteDoc(doc(db, 'positions', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }, []);

  const updateWorkSchedule = useCallback(
    async (input: {
      activeDays: WorkDayName[];
      clockInTime: string;
      clockOutTime: string;
      lateToleranceMinutes: number;
    }) => {
      const id = workSchedule?.id || 'sched_stark';
      const path = `workSchedule/${id}`;
      try {
        if (workSchedule) {
          await updateDoc(doc(db, 'workSchedule', id), {
            activeDays: input.activeDays,
            clockInTime: input.clockInTime,
            clockOutTime: input.clockOutTime,
            lateToleranceMinutes: Math.max(0, Math.min(180, Math.round(input.lateToleranceMinutes))),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'workSchedule', id), {
            id,
            ownerUid: COMPANY_SCOPE,
            activeDays: input.activeDays,
            clockInTime: input.clockInTime,
            clockOutTime: input.clockOutTime,
            lateToleranceMinutes: Math.max(0, Math.min(180, Math.round(input.lateToleranceMinutes))),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [workSchedule]
  );

  const addEmployee = useCallback(
    async (input: {
      employeeCode: string;
      fullName: string;
      email: string;
      essPassword: string;
      positionId: string;
      dailyRate: number;
      phone: string;
      joinDate: string;
      status: 'Aktif' | 'Nonaktif';
    }) => {
      const pos = positions.find((p) => p.id === input.positionId);
      if (!pos) throw new Error('Jabatan yang dipilih tidak ditemukan.');

      const id = makeSafeId('emp');
      const path = `employees/${id}`;
      const avatarColor = AVATAR_PALETTE[employees.length % AVATAR_PALETTE.length];

      try {
        await setDoc(doc(db, 'employees', id), {
          id,
          ownerUid: COMPANY_SCOPE,
          employeeCode: input.employeeCode.trim().slice(0, 24),
          fullName: input.fullName.trim().slice(0, 120),
          email: input.email.trim().toLowerCase().slice(0, 160),
          essPassword: input.essPassword.trim().slice(0, 64),
          positionId: pos.id,
          positionTitle: pos.title,
          department: pos.department,
          dailyRate: Math.max(0, Math.round(input.dailyRate)),
          phone: input.phone.trim().slice(0, 30),
          joinDate: formatDisplayDate(input.joinDate),
          status: input.status,
          avatarColor,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [positions, employees.length]
  );

  const updateEmployee = useCallback(
    async (
      id: string,
      input: {
        employeeCode: string;
        fullName: string;
        email: string;
        essPassword: string;
        positionId: string;
        dailyRate: number;
        phone: string;
        joinDate: string;
        status: 'Aktif' | 'Nonaktif';
      }
    ) => {
      const pos = positions.find((p) => p.id === input.positionId);
      if (!pos) throw new Error('Jabatan yang dipilih tidak ditemukan.');

      const path = `employees/${id}`;
      try {
        await updateDoc(doc(db, 'employees', id), {
          employeeCode: input.employeeCode.trim().slice(0, 24),
          fullName: input.fullName.trim().slice(0, 120),
          email: input.email.trim().toLowerCase().slice(0, 160),
          essPassword: input.essPassword.trim().slice(0, 64),
          positionId: pos.id,
          positionTitle: pos.title,
          department: pos.department,
          dailyRate: Math.max(0, Math.round(input.dailyRate)),
          phone: input.phone.trim().slice(0, 30),
          joinDate: formatDisplayDate(input.joinDate),
          status: input.status,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [positions]
  );

  const deleteEmployee = useCallback(async (id: string) => {
    const path = `employees/${id}`;
    try {
      await deleteDoc(doc(db, 'employees', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }, []);

  const clockInSelfie = useCallback(
    async (employee: Employee, photoDataUrl: string) => {
      const now = new Date();
      const dateKey = toDateKey(now);
      const displayDate = formatDisplayDate(now);
      const clockInTime = formatTimeHHMM(now);
      const scheduleStart = workSchedule?.clockInTime || '08:00';
      const tolerance = workSchedule?.lateToleranceMinutes ?? 15;
      const status = isLateClockIn(clockInTime, scheduleStart, tolerance) ? 'Terlambat' : 'Hadir';

      const id = makeSafeId('att');
      const path = `attendance/${id}`;

      const payload: AttendanceRecord = {
        id,
        ownerUid: COMPANY_SCOPE,
        employeeId: employee.id,
        employeeEmail: employee.email,
        employeeName: employee.fullName,
        department: employee.department,
        dateKey,
        displayDate,
        clockInTime,
        clockOutTime: '',
        clockInPhoto: photoDataUrl.slice(0, 295000),
        clockOutPhoto: '',
        workMinutes: 0,
        status,
      };

      try {
        await setDoc(doc(db, 'attendance', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return payload;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [workSchedule]
  );

  const clockOutSelfie = useCallback(async (attendanceRecord: AttendanceRecord, photoDataUrl: string) => {
    const now = new Date();
    const clockOutTime = formatTimeHHMM(now);
    const workMinutes = calcWorkMinutes(attendanceRecord.clockInTime, clockOutTime);
    const path = `attendance/${attendanceRecord.id}`;

    try {
      await updateDoc(doc(db, 'attendance', attendanceRecord.id), {
        clockOutTime,
        clockOutPhoto: photoDataUrl.slice(0, 295000),
        workMinutes,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }, []);

  const submitLeaveRequest = useCallback(
    async (
      employee: Employee,
      input: { leaveType: LeaveType; startDateInput: string; endDateInput: string; reason: string }
    ) => {
      const startDate = formatDisplayDate(input.startDateInput);
      const endDate = formatDisplayDate(input.endDateInput);
      const totalDays = countDaysInclusive(input.startDateInput, input.endDateInput);
      const id = makeSafeId('lv');
      const path = `leaveRequests/${id}`;

      try {
        await setDoc(doc(db, 'leaveRequests', id), {
          id,
          ownerUid: COMPANY_SCOPE,
          employeeId: employee.id,
          employeeEmail: employee.email,
          employeeName: employee.fullName,
          department: employee.department,
          leaveType: input.leaveType,
          startDate,
          endDate,
          totalDays,
          reason: input.reason.trim().slice(0, 500),
          status: 'Menunggu',
          reviewedBy: '',
          reviewNote: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    []
  );

  const reviewLeaveRequest = useCallback(
    async (
      leave: LeaveRequest,
      decision: Exclude<LeaveStatus, 'Menunggu'>,
      reviewNote: string,
      reviewerName: string
    ) => {
      const notifId = makeSafeId('ntf');
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'leaveRequests', leave.id), {
          status: decision,
          reviewedBy: reviewerName.trim().slice(0, 120),
          reviewNote: reviewNote.trim().slice(0, 300),
          updatedAt: serverTimestamp(),
        });

        const isApproved = decision === 'Disetujui';
        batch.set(doc(db, 'notifications', notifId), {
          id: notifId,
          ownerUid: COMPANY_SCOPE,
          employeeId: leave.employeeId,
          employeeEmail: leave.employeeEmail,
          title: isApproved
            ? `Cuti Disetujui (${leave.leaveType})`
            : `Pengajuan Cuti Ditolak`,
          message: isApproved
            ? `Pengajuan ${leave.leaveType} tanggal ${leave.startDate} s.d. ${leave.endDate} telah disetujui oleh ${reviewerName}.`
            : `Pengajuan ${leave.leaveType} tanggal ${leave.startDate} ditolak. Catatan: ${reviewNote || 'Silakan hubungi HR.'}`,
          type: isApproved ? 'leave_approved' : 'leave_rejected',
          relatedId: leave.id,
          isRead: false,
          createdAt: serverTimestamp(),
        });

        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `leaveRequests/${leave.id}`);
      }
    },
    []
  );

  const saveOrPayPayroll = useCallback(
    async (
      employee: Employee,
      periodStartDisplay: string,
      periodEndDisplay: string,
      daysWorked: number,
      markAsPaid: boolean
    ) => {
      const totalPay = Math.max(0, daysWorked * employee.dailyRate);
      const existing = payrollRecords.find(
        (p) =>
          p.employeeId === employee.id &&
          p.periodStart === periodStartDisplay &&
          p.periodEnd === periodEndDisplay
      );

      const paidAt = markAsPaid ? formatDisplayDate(new Date()) : '';
      const status = markAsPaid ? 'Dibayarkan' : 'Draft';
      const payrollId = existing?.id || makeSafeId('pay');

      try {
        if (existing) {
          await updateDoc(doc(db, 'payrollRecords', payrollId), {
            daysWorked,
            totalPay,
            status,
            paidAt,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'payrollRecords', payrollId), {
            id: payrollId,
            ownerUid: COMPANY_SCOPE,
            employeeId: employee.id,
            employeeEmail: employee.email,
            employeeName: employee.fullName,
            positionTitle: employee.positionTitle,
            periodStart: periodStartDisplay,
            periodEnd: periodEndDisplay,
            dailyRate: employee.dailyRate,
            daysWorked,
            totalPay,
            status,
            paidAt,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (markAsPaid) {
          const notifId = makeSafeId('ntf');
          await setDoc(doc(db, 'notifications', notifId), {
            id: notifId,
            ownerUid: COMPANY_SCOPE,
            employeeId: employee.id,
            employeeEmail: employee.email,
            title: 'Payroll Harian Dibayarkan',
            message: `Gaji periode ${periodStartDisplay} – ${periodEndDisplay} (${daysWorked} hari hadir) sebesar Rp ${totalPay.toLocaleString('id-ID')} telah dibayarkan.`,
            type: 'payroll_paid',
            relatedId: payrollId,
            isRead: false,
            createdAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'payrollRecords');
      }
    },
    [payrollRecords]
  );

  const markNotificationRead = useCallback(async (notificationId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notificationId), {
        isRead: true,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
    }
  }, []);

  const dismissBannerNotification = useCallback(() => {
    setLatestBannerNotification(null);
  }, []);

  const value: HRMContextValue = {
    dataLoading,
    appMode,
    setAppMode,
    backofficeSession,
    essEmployee,
    positions,
    workSchedule,
    employees,
    attendance,
    leaveRequests,
    payrollRecords,
    notifications,
    latestBannerNotification,
    dismissBannerNotification,
    pushPermission,
    enablePushNotifications,
    loginBackoffice,
    logoutBackoffice,
    loginEmployeeESS,
    logoutEmployeeESS,
    addPosition,
    updatePosition,
    deletePosition,
    updateWorkSchedule,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    clockInSelfie,
    clockOutSelfie,
    submitLeaveRequest,
    reviewLeaveRequest,
    saveOrPayPayroll,
    markNotificationRead,
  };

  return <HRMContext.Provider value={value}>{children}</HRMContext.Provider>;
};

export function useHRM(): HRMContextValue {
  const ctx = useContext(HRMContext);
  if (!ctx) throw new Error('useHRM must be used inside HRMProvider');
  return ctx;
}
