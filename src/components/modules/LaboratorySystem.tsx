import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  FlaskConical,
  Microscope,
  PlayCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { AVAILABLE_LAB_TESTS, evaluateLabFlag } from '../../data/seedData';
import { useHms } from '../../store/hmsStore';
import type { LabOrder, LabStatus, PriorityLevel } from '../../types/hms';
import { LabStatusBadge, PriorityBadge } from '../shared/StatusBadge';
import { ReportModal } from '../shared/ReportModal';

export const LaboratorySystem: React.FC = () => {
  const { state, addManualLabOrder, updateLabStatus, publishLabReport } =
    useHms();

  const [statusFilter, setStatusFilter] = useState<'All' | LabStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Walk-in manual test entry
  const [walkInPatientId, setWalkInPatientId] = useState(
    state.patients[0]?.id ?? ''
  );
  const [walkInTestName, setWalkInTestName] = useState(AVAILABLE_LAB_TESTS[0]);
  const [walkInPriority, setWalkInPriority] = useState<PriorityLevel>('Normal');

  // Lab Report Entry Modal state
  const [editingOrder, setEditingOrder] = useState<LabOrder | null>(null);
  const [paramValues, setParamValues] = useState<Record<string, string>>({});
  const [technicianName, setTechnicianName] = useState(
    'Dr. Kavitha Rao (Sr. Pathologist)'
  );
  const [remarks, setRemarks] = useState('');

  // Report Preview Modal state
  const [viewingOrder, setViewingOrder] = useState<LabOrder | null>(null);

  const counts = useMemo(() => {
    return {
      pending: state.labOrders.filter((l) => l.status === 'Sample Pending')
        .length,
      processing: state.labOrders.filter((l) => l.status === 'Processing')
        .length,
      ready: state.labOrders.filter((l) => l.status === 'Report Ready').length,
      total: state.labOrders.length,
    };
  }, [state.labOrders]);

  const filteredOrders = useMemo(() => {
    return state.labOrders.filter((order) => {
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const pat = state.patients.find((p) => p.id === order.patientId);
        const s = searchQuery.toLowerCase();
        return (
          order.orderCode.toLowerCase().includes(s) ||
          order.testName.toLowerCase().includes(s) ||
          pat?.name.toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [searchQuery, state.labOrders, state.patients, statusFilter]);

  const handleOpenEntryModal = (order: LabOrder) => {
    const initial: Record<string, string> = {};
    for (const p of order.parameters) {
      initial[p.name] = p.value;
    }
    setParamValues(initial);
    setRemarks(order.remarks ?? '');
    setTechnicianName(
      order.technicianName ?? 'Dr. Kavitha Rao (Sr. Pathologist)'
    );
    setEditingOrder(order);
  };

  const handleAutofillSampleValues = () => {
    if (!editingOrder) return;
    const filled: Record<string, string> = {};
    for (const p of editingOrder.parameters) {
      const rangeMatch = p.normalRange.match(/([\d.]+)\s*-\s*([\d.]+)/);
      if (rangeMatch) {
        const min = Number(rangeMatch[1]);
        const max = Number(rangeMatch[2]);
        const mid = (min + max) / 2;
        filled[p.name] = Number.isInteger(min) && Number.isInteger(max)
          ? String(Math.round(mid))
          : mid.toFixed(1);
      } else {
        filled[p.name] = p.normalRange;
      }
    }
    setParamValues(filled);
    if (!remarks) {
      setRemarks('All parameters within expected physiological reference range.');
    }
  };

  const handlePublishReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    publishLabReport(editingOrder.id, paramValues, technicianName, remarks);
    setEditingOrder(null);
  };

  const handleAddWalkIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walkInPatientId) return;
    addManualLabOrder({
      patientId: walkInPatientId,
      testName: walkInTestName,
      priority: walkInPriority,
    });
  };

  return (
    <div className="space-y-6">
      {/* Lab KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">Sample Pending</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-[#F59E0B]">
            {counts.pending}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">Processing</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-sky-600">
            {counts.processing}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">Report Ready</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-[#0F766E]">
            {counts.ready}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <p className="text-xs font-semibold text-slate-500">Total Orders</p>
          <p className="mt-1 font-mono text-2xl font-extrabold text-[#0F172A]">
            {counts.total}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Manual Walk-In Lab Test Entry */}
        <section className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs h-fit">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <FilePlus2 className="h-4 w-4 text-[#0F766E]" />
            <div>
              <h2 className="text-sm font-extrabold text-[#0F172A]">
                Manual Walk-In Test Entry
              </h2>
              <p className="text-xs text-slate-500">
                Doctor orders auto-populate; add direct walk-ins here
              </p>
            </div>
          </div>

          <form onSubmit={handleAddWalkIn} className="mt-4 space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-700">
                Select Patient
              </label>
              <select
                value={walkInPatientId}
                onChange={(e) => setWalkInPatientId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-semibold focus:border-[#0F766E] focus:outline-hidden"
              >
                {state.patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.age}y / {p.gender[0]})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">
                Diagnostic Investigation
              </label>
              <select
                value={walkInTestName}
                onChange={(e) => setWalkInTestName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-sm font-semibold focus:border-[#0F766E] focus:outline-hidden"
              >
                {AVAILABLE_LAB_TESTS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700">
                Sample Priority
              </label>
              <div className="mt-1 grid grid-cols-3 gap-1.5">
                {(['Normal', 'Senior Citizen', 'Emergency'] as const).map(
                  (lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setWalkInPriority(lvl)}
                      className={`rounded-lg border py-1.5 text-[11px] font-bold cursor-pointer ${
                        walkInPriority === lvl
                          ? 'border-[#0F766E] bg-[#0F766E] text-white'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {lvl === 'Senior Citizen' ? 'Senior' : lvl}
                    </button>
                  )
                )}
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] py-2.5 text-xs font-bold text-white hover:bg-[#0d655e] cursor-pointer"
            >
              <FlaskConical className="h-4 w-4" />
              Create Lab Order
            </button>
          </form>
        </section>

        {/* Lab Processing Queue */}
        <section className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <Microscope className="h-4 w-4 text-[#0F766E]" />
              <div>
                <h2 className="text-sm font-extrabold text-[#0F172A]">
                  Laboratory Diagnostic Pipeline
                </h2>
                <p className="text-xs text-slate-500">
                  Sample Pending → Processing → Report Ready (Instant Patient Sync)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search order, test, patient..."
                  className="rounded-lg border border-slate-200 bg-[#F8FAFC] py-1.5 pl-8 pr-3 text-xs focus:border-[#0F766E] focus:outline-hidden"
                />
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {(
              ['All', 'Sample Pending', 'Processing', 'Report Ready'] as const
            ).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-[#0F766E] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="mt-4 space-y-3">
            {filteredOrders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-8 text-center text-xs text-slate-500">
                No laboratory orders found in this stage.
              </div>
            ) : (
              filteredOrders.map((order) => {
                const pat = state.patients.find((p) => p.id === order.patientId);
                const doc = state.doctors.find((d) => d.id === order.doctorId);

                return (
                  <div
                    key={order.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-white px-2 py-0.5 font-mono text-xs font-bold text-[#0F766E] border border-slate-200">
                          {order.orderCode}
                        </span>
                        <LabStatusBadge status={order.status} />
                        <PriorityBadge priority={order.priority} />
                        <span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          {order.source}
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-extrabold text-[#0F172A]">
                        {order.testName}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({order.category})
                        </span>
                      </h3>
                      <p className="text-xs text-slate-600">
                        Patient: <strong>{pat?.name}</strong> ({pat?.age}y/{pat?.gender[0]})
                        {doc ? ` • Ordered by ${doc.name}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {order.status === 'Sample Pending' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateLabStatus(
                              order.id,
                              'Processing',
                              'Ramesh Iyer (Sr. Lab Tech)'
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700 cursor-pointer"
                        >
                          <PlayCircle className="h-3.5 w-3.5" />
                          Collect & Process
                        </button>
                      )}

                      {order.status === 'Processing' && (
                        <button
                          type="button"
                          onClick={() => handleOpenEntryModal(order)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0d655e] cursor-pointer"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          Enter & Publish Report
                        </button>
                      )}

                      {order.status === 'Sample Pending' && (
                        <button
                          type="button"
                          onClick={() => handleOpenEntryModal(order)}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Quick Enter Report
                        </button>
                      )}

                      {order.status === 'Report Ready' && (
                        <button
                          type="button"
                          onClick={() => setViewingOrder(order)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#CCFBF1] px-3.5 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#14B8A6]/30 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          View Published Report
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Interactive Lab Report Entry Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs overflow-y-auto">
          <div className="my-8 w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-extrabold text-[#0F172A]">
                    Lab Report Entry — {editingOrder.testName}
                  </h3>
                  <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-[#0F766E]">
                    {editingOrder.orderCode}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Patient:{' '}
                  {
                    state.patients.find((p) => p.id === editingOrder.patientId)
                      ?.name
                  }
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handlePublishReport} className="mt-4 space-y-4">
              <div className="flex items-center justify-between rounded-xl bg-[#CCFBF1]/40 px-3.5 py-2 text-xs">
                <span className="font-semibold text-[#0F766E]">
                  Normal range flags update automatically as you enter readings.
                </span>
                <button
                  type="button"
                  onClick={handleAutofillSampleValues}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-bold text-[#0F766E] shadow-2xs hover:bg-slate-50 cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  Auto-Fill Demo Values
                </button>
              </div>

              <div className="space-y-2.5">
                {editingOrder.parameters.map((param) => {
                  const val = paramValues[param.name] ?? '';
                  const flag = evaluateLabFlag(val, param.normalRange);
                  return (
                    <div
                      key={param.name}
                      className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 sm:grid-cols-12 sm:items-center"
                    >
                      <div className="sm:col-span-5">
                        <p className="text-xs font-bold text-[#0F172A]">
                          {param.name}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Normal: {param.normalRange} {param.unit}
                        </p>
                      </div>
                      <div className="sm:col-span-4 flex items-center gap-1.5">
                        <input
                          type="text"
                          required
                          value={val}
                          onChange={(e) =>
                            setParamValues((prev) => ({
                              ...prev,
                              [param.name]: e.target.value,
                            }))
                          }
                          placeholder="Enter value"
                          className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-[#0F172A] focus:border-[#0F766E] focus:outline-hidden"
                        />
                        <span className="text-[11px] text-slate-500 shrink-0">
                          {param.unit}
                        </span>
                      </div>
                      <div className="sm:col-span-3 sm:text-right">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            flag === 'Normal'
                              ? 'bg-emerald-100 text-emerald-800'
                              : flag === 'High'
                                ? 'bg-[#EF4444]/15 text-[#EF4444]'
                                : flag === 'Low'
                                  ? 'bg-[#F59E0B]/15 text-amber-800'
                                  : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {flag}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Technician / Pathologist
                  </label>
                  <input
                    type="text"
                    value={technicianName}
                    onChange={(e) => setTechnicianName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">
                    Clinical Remarks
                  </label>
                  <input
                    type="text"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Optional pathologist note..."
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-5 py-2 text-xs font-bold text-white hover:bg-[#0d655e] cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Publish to Patient Portal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingOrder && (
        <ReportModal
          order={viewingOrder}
          patient={
            state.patients.find((p) => p.id === viewingOrder.patientId) ??
            state.patients[0]
          }
          doctor={state.doctors.find((d) => d.id === viewingOrder.doctorId)}
          onClose={() => setViewingOrder(null)}
        />
      )}
    </div>
  );
};
