import React from 'react';
import { Download, FlaskConical, Printer, X } from 'lucide-react';
import type { Doctor, LabOrder, Patient } from '../../types/hms';

interface ReportModalProps {
  order: LabOrder;
  patient: Patient;
  doctor?: Doctor;
  onClose: () => void;
}

export function downloadLabReportText(
  order: LabOrder,
  patient: Patient,
  doctor?: Doctor
) {
  const lines = [
    '====================================================',
    '        MEDISYNC HMS - DIAGNOSTIC LAB REPORT        ',
    '====================================================',
    `Order Code : ${order.orderCode}`,
    `Test Name  : ${order.testName} (${order.category})`,
    `Patient    : ${patient.name} (${patient.age}y / ${patient.gender})`,
    `ABHA ID    : ${patient.abhaId}`,
    `Ordered By : ${doctor ? doctor.name : 'Walk-In Self Request'}`,
    `Reported   : ${
      order.reportedAt
        ? new Date(order.reportedAt).toLocaleString('en-IN')
        : new Date().toLocaleString('en-IN')
    }`,
    '----------------------------------------------------',
    'PARAMETER               VALUE       NORMAL RANGE       STATUS',
    '----------------------------------------------------',
    ...order.parameters.map(
      (p) =>
        `${p.name.padEnd(23)} ${(p.value + ' ' + p.unit).padEnd(11)} ${p.normalRange.padEnd(18)} ${p.flag}`
    ),
    '----------------------------------------------------',
    `Remarks    : ${order.remarks || 'Correlate clinically.'}`,
    `Technician : ${order.technicianName || 'MediSync Lab Team'}`,
    '====================================================',
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${order.orderCode}_${patient.name.replace(/\s+/g, '_')}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

export const ReportModal: React.FC<ReportModalProps> = ({
  order,
  patient,
  doctor,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#CCFBF1] text-[#0F766E]">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  {order.testName} Report
                </h3>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-[#0F766E]">
                  {order.orderCode}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                NABL Accredited MediSync Diagnostics • {order.category}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 no-print cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#F8FAFC] p-4 border border-slate-200 text-xs">
          <div>
            <span className="text-slate-500">Patient Name:</span>{' '}
            <span className="font-bold text-[#0F172A]">
              {patient.name} ({patient.age}y/{patient.gender[0]})
            </span>
          </div>
          <div>
            <span className="text-slate-500">Referring Doctor:</span>{' '}
            <span className="font-semibold text-[#0F766E]">
              {doctor ? doctor.name : 'Walk-In Request'}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Phone:</span>{' '}
            <span className="font-medium text-slate-700">{patient.phone}</span>
          </div>
          <div>
            <span className="text-slate-500">Reported On:</span>{' '}
            <span className="font-medium text-slate-700">
              {order.reportedAt
                ? new Date(order.reportedAt).toLocaleString('en-IN')
                : 'Just now'}
            </span>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Investigation</th>
                <th className="px-3.5 py-2.5 font-semibold">Observed Value</th>
                <th className="px-3.5 py-2.5 font-semibold">Reference Range</th>
                <th className="px-3.5 py-2.5 font-semibold">Flag</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {order.parameters.map((param) => (
                <tr key={param.name}>
                  <td className="px-3.5 py-2.5 font-semibold text-[#0F172A]">
                    {param.name}
                  </td>
                  <td className="px-3.5 py-2.5 font-mono font-bold text-[#0F172A]">
                    {param.value || '—'} {param.unit}
                  </td>
                  <td className="px-3.5 py-2.5 text-slate-500">
                    {param.normalRange} {param.unit}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        param.flag === 'Normal'
                          ? 'bg-emerald-100 text-emerald-800'
                          : param.flag === 'High'
                            ? 'bg-[#EF4444]/15 text-[#EF4444]'
                            : param.flag === 'Low'
                              ? 'bg-[#F59E0B]/15 text-amber-800'
                              : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {param.flag}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {order.remarks && (
          <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700 border border-slate-200">
            <span className="font-bold text-[#0F172A]">Pathologist Remarks: </span>
            {order.remarks}
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 no-print">
          <span className="text-xs text-slate-500">
            Verified by: <strong className="text-slate-700">{order.technicianName || 'MediSync Lab'}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadLabReportText(order, patient, doctor)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Download Report
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0d655e] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Report
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
