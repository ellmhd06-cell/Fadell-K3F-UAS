import React, { useMemo, useState } from 'react';
import { Banknote, CheckCircle2, FileCheck2 } from 'lucide-react';
import { useHRM } from '../../context/HRMContext';
import { Employee } from '../../types/hrm';
import { formatDisplayDate, formatRupiah, getMonthDateRange } from '../../utils/formatters';

export const PayrollView: React.FC = () => {
  const { employees, attendance, payrollRecords, saveOrPayPayroll } = useHRM();

  const defaultRange = useMemo(() => getMonthDateRange(new Date()), []);
  const [periodStartInput, setPeriodStartInput] = useState(defaultRange.startKey);
  const [periodEndInput, setPeriodEndInput] = useState(defaultRange.endKey);
  const [busyEmpId, setBusyEmpId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);

  const periodStartDisplay = formatDisplayDate(periodStartInput);
  const periodEndDisplay = formatDisplayDate(periodEndInput);

  const payrollRows = useMemo(() => {
    return employees.map((emp) => {
      const uniqueDates = new Set<string>();
      attendance.forEach((a) => {
        if (
          a.employeeId === emp.id &&
          a.dateKey >= periodStartInput &&
          a.dateKey <= periodEndInput
        ) {
          uniqueDates.add(a.dateKey);
        }
      });

      const daysWorked = uniqueDates.size;
      const calculatedPay = daysWorked * emp.dailyRate;
      const savedRecord = payrollRecords.find(
        (p) =>
          p.employeeId === emp.id &&
          p.periodStart === periodStartDisplay &&
          p.periodEnd === periodEndDisplay
      );

      return {
        employee: emp,
        daysWorked,
        calculatedPay,
        savedRecord,
      };
    });
  }, [employees, attendance, payrollRecords, periodStartInput, periodEndInput, periodStartDisplay, periodEndDisplay]);

  const totals = useMemo(() => {
    let totalDays = 0;
    let totalAmount = 0;
    let totalPaid = 0;
    for (const row of payrollRows) {
      totalDays += row.daysWorked;
      totalAmount += row.calculatedPay;
      if (row.savedRecord?.status === 'Dibayarkan') {
        totalPaid += row.savedRecord.totalPay;
      }
    }
    return { totalDays, totalAmount, totalPaid };
  }, [payrollRows]);

  const handleProcessOne = async (emp: Employee, daysWorked: number, markAsPaid: boolean) => {
    setBusyEmpId(emp.id);
    try {
      await saveOrPayPayroll(emp, periodStartDisplay, periodEndDisplay, daysWorked, markAsPaid);
    } finally {
      setBusyEmpId(null);
    }
  };

  const handlePayAllEligible = async () => {
    setBulkBusy(true);
    try {
      for (const row of payrollRows) {
        if (row.daysWorked > 0 && row.savedRecord?.status !== 'Dibayarkan') {
          await saveOrPayPayroll(
            row.employee,
            periodStartDisplay,
            periodEndDisplay,
            row.daysWorked,
            true
          );
        }
      }
    } finally {
      setBulkBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Period Selector & Summary Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Periode Awal ({periodStartDisplay})
            </label>
            <input
              type="date"
              value={periodStartInput}
              onChange={(e) => setPeriodStartInput(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-mono text-slate-900 focus:outline-none focus:border-indigo-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Periode Akhir ({periodEndDisplay})
            </label>
            <input
              type="date"
              value={periodEndInput}
              onChange={(e) => setPeriodEndInput(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-mono text-slate-900 focus:outline-none focus:border-indigo-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <div>
            <p className="text-xs text-slate-500">Total Kehadiran</p>
            <p className="font-mono tabular-nums text-lg font-bold text-slate-900">
              {totals.totalDays} hari
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Total Beban Payroll</p>
            <p className="font-mono tabular-nums text-lg font-bold text-indigo-600">
              {formatRupiah(totals.totalAmount)}
            </p>
          </div>
          <button
            type="button"
            disabled={bulkBusy || totals.totalDays === 0}
            onClick={handlePayAllEligible}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Banknote className="w-4 h-4" />
            <span>{bulkBusy ? 'Memproses...' : 'Bayarkan Semua yang Hadir'}</span>
          </button>
        </div>
      </div>

      {/* Payroll Calculation Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold text-slate-900">
              Rincian Payroll Harian Murni ({periodStartDisplay} – {periodEndDisplay})
            </h2>
            <p className="text-xs text-slate-500">
              Rumus otomatis: Jumlah Hari Tercatat Masuk × Tarif Gaji Harian.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-emerald-700 font-semibold">
            Sudah Dibayarkan: {formatRupiah(totals.totalPaid)}
          </span>
        </div>

        {payrollRows.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Belum ada data karyawan untuk dihitung.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Karyawan</th>
                  <th className="py-3 px-4 text-right">Tarif Harian</th>
                  <th className="py-3 px-4 text-right">Hari Masuk</th>
                  <th className="py-3 px-4 text-right">Total Gaji</th>
                  <th className="py-3 px-4">Status Pembayaran</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {payrollRows.map(({ employee, daysWorked, calculatedPay, savedRecord }) => {
                  const isPaid = savedRecord?.status === 'Dibayarkan';
                  const isBusy = busyEmpId === employee.id;

                  return (
                    <tr key={employee.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{employee.fullName}</p>
                        <p className="text-xs text-slate-500">
                          {employee.employeeCode} · {employee.positionTitle}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatRupiah(employee.dailyRate)}/hari
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {daysWorked} hari
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {formatRupiah(calculatedPay)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isPaid ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Dibayarkan · {savedRecord.paidAt}</span>
                          </span>
                        ) : savedRecord?.status === 'Draft' ? (
                          <span className="text-xs font-semibold text-amber-700">Draft Tersimpan</span>
                        ) : (
                          <span className="text-xs font-medium text-slate-500">Belum Diproses</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {!isPaid ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleProcessOne(employee, daysWorked, false)}
                              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                            >
                              <FileCheck2 className="w-3.5 h-3.5" />
                              <span>Draft</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy || daysWorked === 0}
                              onClick={() => handleProcessOne(employee, daysWorked, true)}
                              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                            >
                              <Banknote className="w-3.5 h-3.5" />
                              <span>Bayar</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Selesai</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
