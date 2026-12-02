import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CalendarClock,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Smartphone,
  Users,
  X,
} from 'lucide-react';
import { useHRM } from '../../context/HRMContext';
import { formatDisplayDate, formatRupiah, getMonthDateRange, toDateKey } from '../../utils/formatters';
import { PWAInstallButton } from '../PWAInstallButton';
import { StarkBrandLogo } from '../StarkBrandLogo';
import { AttendanceLeaveView } from './AttendanceLeaveView';
import { EmployeesPositionsView } from './EmployeesPositionsView';
import { PayrollView } from './PayrollView';
import { ScheduleView } from './ScheduleView';

type BackofficeTab = 'overview' | 'employees' | 'schedule' | 'attendance' | 'payroll';

const NAV_ITEMS: { id: BackofficeTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'employees', label: 'Karyawan & Jabatan', icon: Users },
  { id: 'schedule', label: 'Hari & Jam Kerja', icon: CalendarClock },
  { id: 'attendance', label: 'Kehadiran & Cuti', icon: ClipboardCheck },
  { id: 'payroll', label: 'Payroll Harian', icon: Banknote },
];

export const BackofficeShell: React.FC = () => {
  const {
    backofficeSession,
    logoutBackoffice,
    setAppMode,
    employees,
    attendance,
    leaveRequests,
    workSchedule,
    reviewLeaveRequest,
  } = useHRM();

  const [activeTab, setActiveTab] = useState<BackofficeTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const todayKey = toDateKey(new Date());
  const todayDisplay = formatDisplayDate(new Date());
  const monthRange = useMemo(() => getMonthDateRange(new Date()), []);

  const activeEmployees = useMemo(
    () => employees.filter((e) => e.status === 'Aktif'),
    [employees]
  );

  const todayAttendance = useMemo(
    () => attendance.filter((a) => a.dateKey === todayKey),
    [attendance, todayKey]
  );

  const pendingLeaves = useMemo(
    () => leaveRequests.filter((l) => l.status === 'Menunggu'),
    [leaveRequests]
  );

  const monthEstimatedPayroll = useMemo(() => {
    let total = 0;
    employees.forEach((emp) => {
      const days = new Set(
        attendance
          .filter(
            (a) =>
              a.employeeId === emp.id &&
              a.dateKey >= monthRange.startKey &&
              a.dateKey <= monthRange.endKey
          )
          .map((a) => a.dateKey)
      ).size;
      total += days * emp.dailyRate;
    });
    return total;
  }, [employees, attendance, monthRange]);

  const currentTabTitle = NAV_ITEMS.find((i) => i.id === activeTab)?.label || 'Ringkasan';

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Fixed Sidebar (260px) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-[260px] bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between">
            <StarkBrandLogo size="sm" />
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Navigation Menu */}
          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full min-h-[44px] flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-3 whitespace-nowrap">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === 'attendance' && pendingLeaves.length > 0 && (
                    <span className="text-xs font-mono font-bold text-amber-700">
                      {pendingLeaves.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer Switch & Sign Out */}
        <div className="p-4 border-t border-slate-200 space-y-2.5">
          <div className="px-1">
            <p className="text-xs font-bold text-slate-900 truncate">{backofficeSession.adminName}</p>
            <p className="text-[11px] text-slate-500 truncate font-mono">{backofficeSession.adminEmail}</p>
          </div>

          <button
            type="button"
            onClick={() => {
              logoutBackoffice();
              setAppMode('mobile');
            }}
            className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>Buka Login Mobile Karyawan</span>
          </button>

          <button
            type="button"
            onClick={logoutBackoffice}
            className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Keluar Backoffice</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">Backoffice</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-bold text-slate-900 truncate">{currentTabTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs font-mono tabular-nums text-slate-500">
              {todayDisplay}
            </span>
            <PWAInstallButton variant="compact" />
          </div>
        </header>

        {/* Viewport Body */}
        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 4-Column KPI Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <p className="text-xs font-semibold text-slate-500">Karyawan Aktif</p>
                  <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                    {activeEmployees.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Total terdaftar: {employees.length} orang
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <p className="text-xs font-semibold text-slate-500">Hadir Hari Ini ({todayDisplay})</p>
                  <p className="mt-2 font-display text-2xl font-bold text-emerald-700 tabular-nums">
                    {todayAttendance.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Jam kerja: {workSchedule ? `${workSchedule.clockInTime}–${workSchedule.clockOutTime}` : '08:00–17:00'}
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <p className="text-xs font-semibold text-slate-500">Cuti Menunggu Approval</p>
                  <p className="mt-2 font-display text-2xl font-bold text-amber-700 tabular-nums">
                    {pendingLeaves.length}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Push notifikasi otomatis saat disetujui
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5">
                  <p className="text-xs font-semibold text-slate-500">Akumulasi Payroll Bulan Ini</p>
                  <p className="mt-2 font-mono text-2xl font-bold text-indigo-600 tabular-nums">
                    {formatRupiah(monthEstimatedPayroll)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 font-mono">
                    {monthRange.startDisplay} – {monthRange.endDisplay}
                  </p>
                </div>
              </div>

              {/* 2-Column Split: Pending Approvals & Recent Attendance */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-slate-900">
                      Antrean Persetujuan Cuti
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('attendance')}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                    >
                      Kelola Semua
                    </button>
                  </div>
                  {pendingLeaves.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      Semua pengajuan cuti sudah diproses.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {pendingLeaves.slice(0, 4).map((lv) => (
                        <div key={lv.id} className="p-4 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {lv.employeeName} · {lv.leaveType}
                            </p>
                            <p className="text-xs text-slate-500 font-mono">
                              {lv.startDate} – {lv.endDate} ({lv.totalDays} hari)
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                reviewLeaveRequest(
                                  lv,
                                  'Disetujui',
                                  'Disetujui dari ringkasan Backoffice.',
                                  backofficeSession.adminName || 'HR Manager STARK'
                                )
                              }
                              className="min-h-[34px] rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                reviewLeaveRequest(
                                  lv,
                                  'Ditolak',
                                  'Mohon jadwalkan ulang.',
                                  backofficeSession.adminName || 'HR Manager STARK'
                                )
                              }
                              className="min-h-[34px] rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                            >
                              Tolak
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-slate-900">
                      Kehadiran Selfie Terbaru
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('attendance')}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                    >
                      Lihat Log
                    </button>
                  </div>
                  {attendance.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      Belum ada catatan kehadiran.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {attendance.slice(0, 5).map((rec) => (
                        <div key={rec.id} className="p-4 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={rec.clockInPhoto}
                              alt={rec.employeeName}
                              className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                              referrerPolicy="no-referrer"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {rec.employeeName}
                              </p>
                              <p className="text-xs text-slate-500 font-mono">
                                {rec.displayDate} · Masuk {rec.clockInTime}
                                {rec.clockOutTime ? ` · Pulang ${rec.clockOutTime}` : ''}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`text-xs font-semibold whitespace-nowrap ${
                              rec.status === 'Hadir' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {rec.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}

          {activeTab === 'employees' && <EmployeesPositionsView />}
          {activeTab === 'schedule' && <ScheduleView />}
          {activeTab === 'attendance' && <AttendanceLeaveView />}
          {activeTab === 'payroll' && <PayrollView />}
        </main>
      </div>
    </div>
  );
};
