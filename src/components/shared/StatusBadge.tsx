import React from 'react';
import type { LabStatus, PriorityLevel, QueueStatus, StockStatus } from '../../types/hms';

export const PriorityBadge: React.FC<{ priority: PriorityLevel }> = ({
  priority,
}) => {
  if (priority === 'Emergency') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#EF4444]/12 px-2.5 py-0.5 text-xs font-bold text-[#EF4444] ring-1 ring-inset ring-[#EF4444]/30">
        <span className="h-1.5 w-1.5 rounded-full bg-[#EF4444] animate-pulse" />
        Emergency
      </span>
    );
  }
  if (priority === 'Senior Citizen') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B]/15 px-2.5 py-0.5 text-xs font-bold text-amber-800 ring-1 ring-inset ring-[#F59E0B]/40">
        Senior Citizen
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
      Normal
    </span>
  );
};

export const QueueStatusBadge: React.FC<{ status: QueueStatus }> = ({
  status,
}) => {
  if (status === 'In Consultation') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#CCFBF1] px-2.5 py-0.5 text-xs font-bold text-[#0F766E] ring-1 ring-inset ring-[#14B8A6]/40">
        <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E] animate-ping" />
        In Consultation
      </span>
    );
  }
  if (status === 'Waiting') {
    return (
      <span className="inline-flex items-center rounded-full bg-[#F59E0B]/15 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
        Waiting
      </span>
    );
  }
  if (status === 'On Hold') {
    return (
      <span className="inline-flex items-center rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-purple-800">
        On Hold
      </span>
    );
  }
  if (status === 'Cancelled') {
    return (
      <span className="inline-flex items-center rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
        Cancelled
      </span>
    );
  }
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
        Completed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500">
      {status}
    </span>
  );
};

export const LabStatusBadge: React.FC<{ status: LabStatus }> = ({ status }) => {
  if (status === 'Report Ready') {
    return (
      <span className="inline-flex items-center rounded-full bg-[#CCFBF1] px-2.5 py-0.5 text-xs font-bold text-[#0F766E]">
        Report Ready
      </span>
    );
  }
  if (status === 'Processing') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
        <span className="h-1.5 w-1.5 rounded-full bg-sky-600 animate-pulse" />
        Processing
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-[#F59E0B]/15 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
      Sample Pending
    </span>
  );
};

export const StockBadge: React.FC<{ status: StockStatus; qty?: number }> = ({
  status,
  qty,
}) => {
  if (status === 'In Stock') {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
        In Stock{typeof qty === 'number' ? ` (${qty})` : ''}
      </span>
    );
  }
  if (status === 'Low Stock') {
    return (
      <span className="inline-flex items-center rounded-full bg-[#F59E0B]/15 px-2 py-0.5 text-[11px] font-semibold text-amber-800 ring-1 ring-[#F59E0B]/30">
        Low Stock{typeof qty === 'number' ? ` (${qty})` : ''}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-[#EF4444]/10 px-2 py-0.5 text-[11px] font-semibold text-[#EF4444] ring-1 ring-[#EF4444]/30">
      Out of Stock
    </span>
  );
};
