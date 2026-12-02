import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Search,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useHRM } from '../../context/HRMContext';
import { Employee, Position } from '../../types/hrm';
import { formatDisplayDate, formatRupiah, toDateKey } from '../../utils/formatters';
import { EmployeeAvatar } from '../EmployeeAvatar';

export const EmployeesPositionsView: React.FC = () => {
  const {
    employees,
    positions,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    addPosition,
    updatePosition,
    deletePosition,
  } = useHRM();

  const [subTab, setSubTab] = useState<'employees' | 'positions'>('employees');
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('Semua');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});

  // Employee Modal State
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [empForm, setEmpForm] = useState({
    employeeCode: '',
    fullName: '',
    email: '',
    essPassword: '',
    positionId: '',
    dailyRate: 400000,
    phone: '',
    joinDateInput: toDateKey(new Date()),
    status: 'Aktif' as 'Aktif' | 'Nonaktif',
  });
  const [empBusy, setEmpBusy] = useState(false);
  const [empFormError, setEmpFormError] = useState('');

  // Position Modal State
  const [posModalOpen, setPosModalOpen] = useState(false);
  const [editingPos, setEditingPos] = useState<Position | null>(null);
  const [posForm, setPosForm] = useState({
    title: '',
    department: '',
    defaultDailyRate: 400000,
  });
  const [posBusy, setPosBusy] = useState(false);

  const departments = useMemo(() => {
    const set = new Set<string>(positions.map((p) => p.department));
    employees.forEach((e) => set.add(e.department));
    return ['Semua', ...Array.from(set)];
  }, [positions, employees]);

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employees.filter((e) => {
      const matchDept = deptFilter === 'Semua' || e.department === deptFilter;
      const matchSearch =
        !q ||
        e.fullName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q) ||
        e.positionTitle.toLowerCase().includes(q);
      return matchDept && matchSearch;
    });
  }, [employees, deptFilter, searchQuery]);

  const openNewEmployee = () => {
    const defaultPos = positions[0];
    const nextNum = employees.length + 1;
    setEditingEmp(null);
    setEmpForm({
      employeeCode: `STK-${String(nextNum).padStart(3, '0')}`,
      fullName: '',
      email: '',
      essPassword: 'stark123',
      positionId: defaultPos?.id || '',
      dailyRate: defaultPos?.defaultDailyRate || 400000,
      phone: '0812-',
      joinDateInput: toDateKey(new Date()),
      status: 'Aktif',
    });
    setEmpFormError('');
    setEmpModalOpen(true);
  };

  const openEditEmployee = (emp: Employee) => {
    setEditingEmp(emp);
    setEmpForm({
      employeeCode: emp.employeeCode,
      fullName: emp.fullName,
      email: emp.email,
      essPassword: emp.essPassword,
      positionId: emp.positionId,
      dailyRate: emp.dailyRate,
      phone: emp.phone,
      joinDateInput: toDateKey(emp.joinDate),
      status: emp.status,
    });
    setEmpFormError('');
    setEmpModalOpen(true);
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmpFormError('');
    if (!empForm.positionId) {
      setEmpFormError('Pilih jabatan terlebih dahulu.');
      return;
    }
    if (empForm.essPassword.trim().length < 4) {
      setEmpFormError('Kata sandi login ESS minimal 4 karakter.');
      return;
    }

    setEmpBusy(true);
    try {
      const payload = {
        employeeCode: empForm.employeeCode,
        fullName: empForm.fullName,
        email: empForm.email,
        essPassword: empForm.essPassword,
        positionId: empForm.positionId,
        dailyRate: Number(empForm.dailyRate) || 0,
        phone: empForm.phone,
        joinDate: formatDisplayDate(empForm.joinDateInput),
        status: empForm.status,
      };
      if (editingEmp) {
        await updateEmployee(editingEmp.id, payload);
      } else {
        await addEmployee(payload);
      }
      setEmpModalOpen(false);
    } catch (err) {
      setEmpFormError(err instanceof Error ? err.message : 'Gagal menyimpan data karyawan.');
    } finally {
      setEmpBusy(false);
    }
  };

  const openNewPosition = () => {
    setEditingPos(null);
    setPosForm({ title: '', department: '', defaultDailyRate: 400000 });
    setPosModalOpen(true);
  };

  const openEditPosition = (pos: Position) => {
    setEditingPos(pos);
    setPosForm({
      title: pos.title,
      department: pos.department,
      defaultDailyRate: pos.defaultDailyRate,
    });
    setPosModalOpen(true);
  };

  const handleSavePosition = async (e: React.FormEvent) => {
    e.preventDefault();
    setPosBusy(true);
    try {
      if (editingPos) {
        await updatePosition(editingPos.id, posForm);
      } else {
        await addPosition(posForm);
      }
      setPosModalOpen(false);
    } finally {
      setPosBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Segmented Sub-Tab & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setSubTab('employees')}
            className={`min-h-[40px] px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'employees'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Data Karyawan &amp; Login ESS ({employees.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('positions')}
            className={`min-h-[40px] px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'positions'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Master Jabatan ({positions.length})
          </button>
        </div>

        {subTab === 'employees' ? (
          <button
            type="button"
            onClick={openNewEmployee}
            disabled={positions.length === 0}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tambah Karyawan</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={openNewPosition}
            className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Jabatan</span>
          </button>
        )}
      </div>

      {subTab === 'employees' ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {/* Search & Department Filter */}
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, NIP, email ESS, atau jabatan..."
                className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              {departments.map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setDeptFilter(dept)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    deptFilter === dept
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>
          </div>

          {filteredEmployees.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-semibold text-slate-900">Tidak ada karyawan ditemukan</p>
              <p className="mt-1 text-xs text-slate-500">
                Ubah kata kunci pencarian atau tambahkan data karyawan baru.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4">Karyawan</th>
                    <th className="py-3 px-4">Jabatan &amp; Divisi</th>
                    <th className="py-3 px-4">Kredensial Login ESS</th>
                    <th className="py-3 px-4 text-right">Gaji Harian</th>
                    <th className="py-3 px-4">Bergabung</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredEmployees.map((emp) => {
                    const isShown = Boolean(revealedPasswords[emp.id]);
                    return (
                      <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <EmployeeAvatar
                              fullName={emp.fullName}
                              seedKey={emp.employeeCode || emp.id}
                              avatarColor={emp.avatarColor}
                              sizeClass="w-10 h-10"
                              roundedClass="rounded-xl"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 truncate">{emp.fullName}</p>
                              <p className="text-xs text-slate-500 font-mono tabular-nums">
                                {emp.employeeCode} · {emp.phone}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">{emp.positionTitle}</p>
                          <p className="text-xs text-slate-500">{emp.department}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-xs font-mono text-slate-800">{emp.email}</p>
                          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 font-mono">
                            <span>Sandi: {isShown ? emp.essPassword : '••••••••'}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedPasswords((prev) => ({ ...prev, [emp.id]: !prev[emp.id] }))
                              }
                              className="p-1 text-slate-400 hover:text-indigo-600 cursor-pointer"
                              aria-label="Lihat kata sandi ESS"
                            >
                              {isShown ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatRupiah(emp.dailyRate)}/hari
                        </td>
                        <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {emp.joinDate}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`text-xs font-semibold ${
                              emp.status === 'Aktif' ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {emp.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditEmployee(emp)}
                              className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                              aria-label={`Ubah ${emp.fullName}`}
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteEmployee(emp.id)}
                              className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              aria-label={`Hapus ${emp.fullName}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {positions.length === 0 ? (
            <div className="p-12 text-center">
              <Briefcase className="w-8 h-8 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-900">Belum ada master jabatan</p>
              <button
                type="button"
                onClick={openNewPosition}
                className="mt-3 min-h-[40px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Buat Jabatan Pertama
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4">Nama Jabatan</th>
                    <th className="py-3 px-4">Departemen</th>
                    <th className="py-3 px-4 text-right">Tarif Harian Standar</th>
                    <th className="py-3 px-4 text-right">Karyawan Terdaftar</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {positions.map((pos) => {
                    const count = employees.filter((e) => e.positionId === pos.id).length;
                    return (
                      <tr key={pos.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-slate-900">{pos.title}</td>
                        <td className="py-3.5 px-4 text-slate-600">{pos.department}</td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {formatRupiah(pos.defaultDailyRate)}/hari
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600">
                          {count} orang
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditPosition(pos)}
                              className="p-2 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                              aria-label={`Ubah jabatan ${pos.title}`}
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deletePosition(pos.id)}
                              className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                              aria-label={`Hapus jabatan ${pos.title}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Employee Modal */}
      {empModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingEmp ? 'Ubah Data & Login ESS Karyawan' : 'Tambah Karyawan Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setEmpModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEmployee} className="p-6 space-y-4 overflow-y-auto">
              <div className="flex items-center gap-3.5 rounded-xl bg-slate-50 border border-slate-200 p-3">
                <EmployeeAvatar
                  fullName={empForm.fullName || 'Karyawan Baru'}
                  seedKey={empForm.employeeCode || empForm.fullName}
                  avatarColor={editingEmp?.avatarColor}
                  sizeClass="w-12 h-12"
                  roundedClass="rounded-xl"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {empForm.fullName.trim() || 'Pratinjau Foto Profil Karyawan'}
                  </p>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Foto profil studio dipilih otomatis sesuai nama karyawan.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Karyawan</label>
                  <input
                    type="text"
                    required
                    value={empForm.employeeCode}
                    onChange={(e) => setEmpForm({ ...empForm, employeeCode: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-sm font-mono focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={empForm.fullName}
                    onChange={(e) => setEmpForm({ ...empForm, fullName: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              {/* ESS Login Credentials Section */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                <p className="text-xs font-bold text-slate-800">
                  Pengaturan Login Mobile PWA (Employee Self-Service)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Email Login ESS</label>
                    <input
                      type="email"
                      required
                      value={empForm.email}
                      onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                      placeholder="nama@stark.co.id"
                      className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi ESS</label>
                    <input
                      type="text"
                      required
                      minLength={4}
                      value={empForm.essPassword}
                      onChange={(e) => setEmpForm({ ...empForm, essPassword: e.target.value })}
                      placeholder="Min. 4 karakter"
                      className="w-full min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-sm font-mono focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jabatan</label>
                  <select
                    value={empForm.positionId}
                    onChange={(e) => {
                      const pos = positions.find((p) => p.id === e.target.value);
                      setEmpForm({
                        ...empForm,
                        positionId: e.target.value,
                        dailyRate: pos ? pos.defaultDailyRate : empForm.dailyRate,
                      });
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:border-indigo-600"
                  >
                    {positions.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.department})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tarif Gaji Harian (Rp/hari)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    required
                    value={empForm.dailyRate}
                    onChange={(e) => setEmpForm({ ...empForm, dailyRate: Number(e.target.value) })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-sm font-mono tabular-nums focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">No. Telepon</label>
                  <input
                    type="text"
                    required
                    value={empForm.phone}
                    onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal Masuk</label>
                  <input
                    type="date"
                    required
                    value={empForm.joinDateInput}
                    onChange={(e) => setEmpForm({ ...empForm, joinDateInput: e.target.value })}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-indigo-600"
                  />
                  <p className="mt-1 text-[11px] text-slate-500 font-mono">
                    {formatDisplayDate(empForm.joinDateInput)}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={empForm.status}
                    onChange={(e) =>
                      setEmpForm({ ...empForm, status: e.target.value as 'Aktif' | 'Nonaktif' })
                    }
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm focus:outline-none focus:border-indigo-600"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Nonaktif">Nonaktif</option>
                  </select>
                </div>
              </div>

              {empFormError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {empFormError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEmpModalOpen(false)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={empBusy}
                  className="min-h-[42px] rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {empBusy ? 'Menyimpan...' : 'Simpan Karyawan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Position Modal */}
      {posModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingPos ? 'Ubah Master Jabatan' : 'Tambah Jabatan Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setPosModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePosition} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Jabatan</label>
                <input
                  type="text"
                  required
                  value={posForm.title}
                  onChange={(e) => setPosForm({ ...posForm, title: e.target.value })}
                  placeholder="Contoh: Senior Backend Engineer"
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Departemen</label>
                <input
                  type="text"
                  required
                  value={posForm.department}
                  onChange={(e) => setPosForm({ ...posForm, department: e.target.value })}
                  placeholder="Contoh: Engineering"
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tarif Gaji Harian Standar (Rp/hari)
                </label>
                <input
                  type="number"
                  min={0}
                  step={5000}
                  required
                  value={posForm.defaultDailyRate}
                  onChange={(e) =>
                    setPosForm({ ...posForm, defaultDailyRate: Number(e.target.value) })
                  }
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3.5 text-sm font-mono tabular-nums focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPosModalOpen(false)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={posBusy}
                  className="min-h-[42px] rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {posBusy ? 'Menyimpan...' : 'Simpan Jabatan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
