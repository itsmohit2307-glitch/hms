import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Download, Printer, X, Stethoscope, CalendarClock } from 'lucide-react';
import type { Doctor, Patient, Prescription, QueueEntry } from '../../types/hms';
import { PriorityBadge } from './StatusBadge';

interface TokenSlipModalProps {
  entry: QueueEntry;
  patient: Patient;
  doctor: Doctor;
  onClose: () => void;
}

export const TokenSlipModal: React.FC<TokenSlipModalProps> = ({
  entry,
  patient,
  doctor,
  onClose,
}) => {
  const qrContainerRef = useRef<HTMLDivElement | null>(null);
  const qrPayload = JSON.stringify({
    type: 'MEDISYNC_TOKEN',
    token: entry.tokenNumber,
    patient: patient.name,
    doctor: doctor.name,
    dept: entry.department,
    priority: entry.priority,
    slot: entry.timeSlot,
  });

  const handleDownloadSlip = () => {
    const svgEl = qrContainerRef.current?.querySelector('svg');
    const svgMarkup = svgEl ? svgEl.outerHTML : '';
    const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>MediSync Token #${entry.tokenNumber}</title>
<style>body{font-family:system-ui,sans-serif;padding:32px;background:#F8FAFC;color:#0F172A}
.card{max-width:380px;margin:0 auto;background:#fff;border:2px dashed #0F766E;border-radius:16px;padding:24px;text-align:center}
h1{font-size:12px;letter-spacing:2px;color:#0F766E;margin:0}
.num{font-size:40px;font-weight:800;margin:8px 0}
.meta{text-align:left;background:#F8FAFC;padding:12px;border-radius:10px;font-size:13px;line-height:1.7}
</style></head><body>
<div class="card">
<h1>MEDISYNC HOSPITAL — OPD TOKEN SLIP</h1>
<div class="num">#${entry.tokenNumber}</div>
<p>${entry.priority} • ${entry.bookingSource} • ${entry.consultationMode}</p>
<div style="margin:16px 0">${svgMarkup}</div>
<div class="meta">
<div><strong>Patient:</strong> ${patient.name} (${patient.age}y/${patient.gender[0]})</div>
<div><strong>ABHA ID:</strong> ${patient.abhaId}</div>
<div><strong>Doctor:</strong> ${doctor.name}</div>
<div><strong>Room:</strong> ${entry.department} (${doctor.roomNumber})</div>
<div><strong>Slot:</strong> ${entry.appointmentDate} • ${entry.timeSlot}</div>
</div></div></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MediSync_Token_${entry.tokenNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 no-print">
          <h3 className="text-base font-bold text-[#0F172A]">
            OPD Token Slip & QR Pass
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border-2 border-dashed border-[#0F766E]/30 bg-[#F8FAFC] p-5 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#0F766E]">
            MediSync Multi-Specialty Hospital
          </p>
          <div className="mt-2 flex items-center justify-center gap-3">
            <span className="font-mono text-4xl font-extrabold text-[#0F172A]">
              #{entry.tokenNumber}
            </span>
            <PriorityBadge priority={entry.priority} />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {entry.bookingSource} • {entry.consultationMode}
          </p>

          <div
            ref={qrContainerRef}
            className="my-4 inline-flex rounded-xl bg-white p-3 shadow-xs border border-slate-200"
          >
            <QRCodeSVG value={qrPayload} size={136} level="M" />
          </div>

          <div className="space-y-1.5 text-left text-xs bg-white rounded-xl p-3.5 border border-slate-200">
            <div className="flex justify-between">
              <span className="text-slate-500">Patient:</span>
              <span className="font-bold text-[#0F172A]">
                {patient.name} ({patient.age}y / {patient.gender[0]})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Doctor:</span>
              <span className="font-semibold text-[#0F766E]">{doctor.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Department / Room:</span>
              <span className="font-medium text-slate-800">
                {entry.department} ({doctor.roomNumber})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Slot:</span>
              <span className="font-medium text-slate-800">
                {entry.appointmentDate} • {entry.timeSlot}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-2 no-print">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleDownloadSlip}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#0F766E]/30 bg-[#CCFBF1]/50 px-3.5 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#CCFBF1] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Download Slip
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0d655e] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Slip
          </button>
        </div>
      </div>
    </div>
  );
};

interface RxModalProps {
  prescription: Prescription;
  patient: Patient;
  doctor: Doctor;
  onClose: () => void;
  onOpenPharmacy?: (rxId: string) => void;
}

export const PrescriptionModal: React.FC<RxModalProps> = ({
  prescription,
  patient,
  doctor,
  onClose,
  onOpenPharmacy,
}) => {
  const qrValue = JSON.stringify({
    type: 'MEDISYNC_RX',
    rxCode: prescription.rxCode,
    patient: patient.name,
    abhaId: patient.abhaId,
    medicines: prescription.medicines.map((m) => m.brandName),
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs overflow-y-auto">
      <div className="my-8 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#CCFBF1] text-[#0F766E]">
              <Stethoscope className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  Digital QR Prescription
                </h3>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-[#0F766E]">
                  {prescription.rxCode}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {doctor.name} • {doctor.qualification} ({doctor.department})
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

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2 rounded-xl bg-[#F8FAFC] p-3.5 border border-slate-200 text-xs space-y-1">
            <p className="font-bold text-[#0F172A] text-sm">
              {patient.name}{' '}
              <span className="font-normal text-slate-500">
                ({patient.age} yrs, {patient.gender})
              </span>
            </p>
            <p className="text-slate-600">
              ABHA ID: <span className="font-mono">{patient.abhaId}</span> • Blood:{' '}
              <span className="font-semibold text-[#EF4444]">{patient.bloodGroup}</span>
            </p>
            <p className="pt-1 text-slate-700">
              <span className="font-semibold">Diagnosis:</span>{' '}
              {prescription.diagnosis}
            </p>
            {prescription.clinicalNotes && (
              <p className="text-slate-600">
                <span className="font-semibold">Advice:</span>{' '}
                {prescription.clinicalNotes}
              </p>
            )}
          </div>
          <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-3">
            <QRCodeSVG value={qrValue} size={96} level="M" />
            <span className="mt-1.5 font-mono text-[10px] font-bold text-slate-500">
              SCAN AT PHARMACY
            </span>
          </div>
        </div>

        <div className="mt-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Prescribed Medicines (Rx)
          </h4>
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-3 py-2 font-semibold">Medicine & Salt</th>
                  <th className="px-3 py-2 font-semibold">Dosage</th>
                  <th className="px-3 py-2 font-semibold">Timing</th>
                  <th className="px-3 py-2 font-semibold">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {prescription.medicines.map((med, i) => (
                  <tr key={`${med.medicineId}-${i}`}>
                    <td className="px-3 py-2">
                      <p className="font-bold text-[#0F172A]">{med.brandName}</p>
                      <p className="text-[11px] text-slate-500">{med.genericSalt}</p>
                    </td>
                    <td className="px-3 py-2 font-mono font-semibold text-[#0F766E]">
                      {med.dosage}
                    </td>
                    <td className="px-3 py-2 text-slate-700">{med.timing}</td>
                    <td className="px-3 py-2 text-slate-700">{med.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {prescription.orderedTests.length > 0 && (
          <div className="mt-3 rounded-xl bg-amber-50/70 border border-amber-200 px-3.5 py-2.5 text-xs">
            <span className="font-bold text-amber-900">Ordered Lab Tests: </span>
            <span className="text-amber-800">
              {prescription.orderedTests.join(', ')}
            </span>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 no-print">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <CalendarClock className="h-3.5 w-3.5 text-[#0F766E]" />
            Follow-up after {prescription.followUpDays} days
          </span>
          <div className="flex items-center gap-2">
            {onOpenPharmacy && (
              <button
                type="button"
                onClick={() => {
                  onOpenPharmacy(prescription.id);
                  onClose();
                }}
                className="rounded-lg bg-[#CCFBF1] px-3.5 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#14B8A6]/30 cursor-pointer"
              >
                Check Medicine Stock & Generic Savings
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0d655e] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Rx
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
