import React, { useMemo, useState } from 'react';
import { Camera, CheckCircle2, Search, X, XCircle } from 'lucide-react';
import { useHRM } from '../../context/HRMContext';
import { AttendanceRecord, LeaveRequest } from '../../types/hrm';
import { formatDuration } from '../../utils/formatters';

export const AttendanceLeaveView: React.FC = () => {
  const { attendance, leaveRequests, reviewLeaveRequest, backofficeSession } = useHRM();

  const [subTab, setSubTab] = useState<'attendance' | 'leave'>('attendance');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [leaveFilter, setLeaveFilter] = useState<'Semua' | 'Menunggu' | 'Disetujui' | 'Ditolak'>('Semua');
  const [noteByLeaveId, setNoteByLeaveId] = useState<Record<string, string>>({});
  const [busyLeaveId, setBusyLeaveId] = useState<string | null>(null);
  const [selectedSelfieRecord, setSelectedSelfieRecord] = useState<AttendanceRecord | null>(null);

  const pendingCount = useMemo(
    () => leaveRequests.filter((l) => l.status === 'Menunggu').length,
    [leaveRequests]
  );

  const filteredAttendance = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return attendance.filter((a) => {
      const matchDate = !dateFilter || a.dateKey === dateFilter;
      const matchSearch =
        !q ||
        a.employeeName.toLowerCase().includes(q) ||
        a.department.toLowerCase().includes(q) ||
        a.displayDate.toLowerCase().includes(q);
      return matchDate && matchSearch;
    });
  }, [attendance, dateFilter, searchQuery]);

  const filteredLeaves = useMemo(() => {
    return leaveRequests.filter((l) => leaveFilter === 'Semua' || l.status === leaveFilter);
  }, [leaveRequests, leaveFilter]);

  const handleReview = async (leave: LeaveRequest, decision: 'Disetujui' | 'Ditolak') => {
    setBusyLeaveId(leave.id);
    try {
      const note = noteByLeaveId[leave.id] || (decision === 'Disetujui' ? 'Disetujui oleh HR.' : 'Tidak disetujui.');
      await reviewLeaveRequest(
        leave,
        decision,
        note,
        backofficeSession.adminName || 'HR Manager STARK'
      );
    } finally {
      setBusyLeaveId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-Tab Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setSubTab('attendance')}
            className={`min-h-[40px] px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'attendance'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Log Kehadiran Selfie ({attendance.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('leave')}
            className={`min-h-[40px] px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'leave'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Persetujuan Cuti ({pendingCount} Menunggu)
          </button>
        </div>
      </div>

      {subTab === 'attendance' ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari karyawan, departemen, atau tanggal..."
                className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm focus:bg-white focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-mono text-slate-700 focus:outline-none focus:border-indigo-600"
              />
              {dateFilter && (
                <button
                  type="button"
                  onClick={() => setDateFilter('')}
                  className="min-h-[40px] px-3 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {filteredAttendance.length === 0 ? (
            <div className="p-12 text-center">
              <Camera className="w-8 h-8 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-900">Belum ada log kehadiran</p>
              <p className="mt-1 text-xs text-slate-500">
                Data presensi selfie dari Mobile PWA karyawan akan muncul di sini secara real-time.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Karyawan</th>
                    <th className="py-3 px-4">Clock-In</th>
                    <th className="py-3 px-4">Clock-Out</th>
                    <th className="py-3 px-4">Durasi</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Bukti Selfie</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredAttendance.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-slate-800 whitespace-nowrap">
                        {rec.displayDate}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{rec.employeeName}</p>
                        <p className="text-xs text-slate-500">{rec.department}</p>
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {rec.clockInTime}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {rec.clockOutTime || '—'}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                        {rec.workMinutes > 0 ? formatDuration(rec.workMinutes) : 'Sedang Bekerja'}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            rec.status === 'Hadir' ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedSelfieRecord(rec)}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-600 transition-colors cursor-pointer"
                        >
                          <img
                            src={rec.clockInPhoto}
                            alt={`Selfie ${rec.employeeName}`}
                            className="w-6 h-6 rounded object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <span>Lihat Foto</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Status Filter */}
          <div className="flex flex-wrap items-center gap-2">
            {(['Semua', 'Menunggu', 'Disetujui', 'Ditolak'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setLeaveFilter(status)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  leaveFilter === status
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {filteredLeaves.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
              <p className="text-sm font-semibold text-slate-900">Tidak ada pengajuan cuti</p>
              <p className="mt-1 text-xs text-slate-500">
                Pengajuan cuti dari Mobile PWA karyawan akan muncul di daftar persetujuan ini.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-200">
              {filteredLeaves.map((leave) => {
                const isPending = leave.status === 'Menunggu';
                const isBusy = busyLeaveId === leave.id;

                return (
                  <div key={leave.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-display text-sm font-bold text-slate-900">
                          {leave.employeeName}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-xs text-slate-600">{leave.department}</span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span
                          className={`text-xs font-bold ${
                            leave.status === 'Disetujui'
                              ? 'text-emerald-700'
                              : leave.status === 'Ditolak'
                              ? 'text-red-600'
                              : 'text-amber-700'
                          }`}
                        >
                          {leave.status}
                        </span>
                      </div>

                      <p className="text-xs font-semibold text-indigo-600 font-mono tabular-nums">
                        {leave.leaveType} · {leave.startDate} s.d. {leave.endDate} ({leave.totalDays} hari)
                      </p>

                      <p className="text-sm text-slate-700">{leave.reason}</p>

                      {!isPending && leave.reviewedBy && (
                        <p className="text-xs text-slate-500 pt-1">
                          Diproses oleh <strong className="text-slate-700">{leave.reviewedBy}</strong>
                          {leave.reviewNote ? ` — "${leave.reviewNote}"` : ''}
                        </p>
                      )}
                    </div>

                    {isPending && (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 lg:w-[440px] shrink-0">
                        <input
                          type="text"
                          value={noteByLeaveId[leave.id] || ''}
                          onChange={(e) =>
                            setNoteByLeaveId((prev) => ({ ...prev, [leave.id]: e.target.value }))
                          }
                          placeholder="Catatan persetujuan (opsional)"
                          className="flex-1 min-h-[42px] rounded-xl border border-slate-200 px-3 text-xs focus:outline-none focus:border-indigo-600"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReview(leave, 'Disetujui')}
                            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Setujui</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReview(leave, 'Ditolak')}
                            className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <XCircle className="w-4 h-4" />
                            <span>Tolak</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Selfie Preview Modal */}
      {selectedSelfieRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Verifikasi Foto Selfie — {selectedSelfieRecord.employeeName}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  {selectedSelfieRecord.displayDate} · {selectedSelfieRecord.department}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSelfieRecord(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-bold text-slate-700 mb-2">
                  Clock-In · {selectedSelfieRecord.clockInTime} ({selectedSelfieRecord.status})
                </p>
                <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                  <img
                    src={selectedSelfieRecord.clockInPhoto}
                    alt={`Clock-In ${selectedSelfieRecord.employeeName}`}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-700 mb-2">
                  Clock-Out · {selectedSelfieRecord.clockOutTime || 'Belum Clock-Out'}
                </p>
                <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center">
                  {selectedSelfieRecord.clockOutPhoto ? (
                    <img
                      src={selectedSelfieRecord.clockOutPhoto}
                      alt={`Clock-Out ${selectedSelfieRecord.employeeName}`}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="text-xs text-slate-500">Belum ada foto Clock-Out</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
