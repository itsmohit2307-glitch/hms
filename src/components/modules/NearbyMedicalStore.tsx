import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  MapPin,
  Navigation,
  PackageCheck,
  Phone,
  Pill,
  QrCode,
  ScanLine,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { useHms } from '../../store/hmsStore';
import type { PharmacyOrder, PharmacyStore } from '../../types/hms';
import { StockBadge } from '../shared/StatusBadge';

interface NearbyMedicalStoreProps {
  initialRxId?: string | null;
}

export const NearbyMedicalStore: React.FC<NearbyMedicalStoreProps> = ({
  initialRxId,
}) => {
  const { state, placePharmacyOrder } = useHms();

  const [selectedRxId, setSelectedRxId] = useState<string>(
    initialRxId || state.prescriptions[0]?.id || ''
  );
  const [rxLookupCode, setRxLookupCode] = useState('');
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<string>(
    state.pharmacies[0]?.id ?? 'pharm-1'
  );
  const [useGeneric, setUseGeneric] = useState<boolean>(true);
  const [fulfillmentMode, setFulfillmentMode] = useState<
    'Store Pickup' | 'Home Delivery'
  >('Store Pickup');
  const [deliveryAddress, setDeliveryAddress] = useState(
    'Flat 302, Greenview Residency, Indiranagar, Bengaluru'
  );
  const [routePreviewStore, setRoutePreviewStore] =
    useState<PharmacyStore | null>(null);
  const [qrScanModalOpen, setQrScanModalOpen] = useState(false);
  const [latestOrder, setLatestOrder] = useState<PharmacyOrder | null>(null);

  useEffect(() => {
    if (initialRxId) {
      setSelectedRxId(initialRxId);
    }
  }, [initialRxId]);

  const activeRx = useMemo(
    () =>
      state.prescriptions.find((r) => r.id === selectedRxId) ??
      state.prescriptions[0],
    [selectedRxId, state.prescriptions]
  );

  const rxPatient = activeRx
    ? state.patients.find((p) => p.id === activeRx.patientId)
    : undefined;
  const rxDoctor = activeRx
    ? state.doctors.find((d) => d.id === activeRx.doctorId)
    : undefined;

  const selectedStore =
    state.pharmacies.find((p) => p.id === selectedPharmacyId) ??
    state.pharmacies[0];

  const getStoreStock = (pharmacyId: string, medicineId: string) => {
    return state.storeInventory.find(
      (i) => i.pharmacyId === pharmacyId && i.medicineId === medicineId
    );
  };

  const totals = useMemo(() => {
    if (!activeRx) {
      return { brandTotal: 0, genericTotal: 0, savings: 0, savingsPct: 0 };
    }
    const brandTotal = activeRx.medicines.reduce(
      (acc, m) => acc + m.brandPrice,
      0
    );
    const genericTotal = activeRx.medicines.reduce(
      (acc, m) => acc + m.genericPrice,
      0
    );
    const savings = Math.max(0, brandTotal - genericTotal);
    const savingsPct =
      brandTotal > 0 ? Math.round((savings / brandTotal) * 100) : 0;
    return { brandTotal, genericTotal, savings, savingsPct };
  }, [activeRx]);

  const handleCodeLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const q = rxLookupCode.trim().toLowerCase();
    if (!q) return;
    const match = state.prescriptions.find(
      (r) => r.rxCode.toLowerCase() === q || r.id.toLowerCase() === q
    );
    if (match) {
      setSelectedRxId(match.id);
      setRxLookupCode('');
    }
  };

  const handlePlaceOrder = () => {
    if (!activeRx || !selectedStore || !rxPatient) return;
    const finalTotal = useGeneric ? totals.genericTotal : totals.brandTotal;
    const finalSavings = useGeneric ? totals.savings : 0;
    const order = placePharmacyOrder({
      prescriptionId: activeRx.id,
      pharmacyId: selectedStore.id,
      patientId: rxPatient.id,
      fulfillmentMode,
      useGeneric,
      totalAmount: finalTotal,
      savingsAmount: finalSavings,
      deliveryAddress:
        fulfillmentMode === 'Home Delivery' ? deliveryAddress : undefined,
    });
    setLatestOrder(order);
  };

  return (
    <div className="space-y-6">
      {/* Prescription QR / ID Lookup Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F766E] text-white">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#0F172A]">
                Nearby Medical Store & Generic Salt Comparator
              </h2>
              <p className="text-xs text-slate-500">
                Lookup Rx via ID or QR scan • Real-time local pharmacy stock & savings
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select Prescription"
              value={activeRx?.id ?? ''}
              onChange={(e) => setSelectedRxId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs font-bold text-[#0F172A] focus:border-[#0F766E] focus:outline-hidden"
            >
              {state.prescriptions.map((rx) => {
                const pat = state.patients.find((p) => p.id === rx.patientId);
                return (
                  <option key={rx.id} value={rx.id}>
                    {rx.rxCode} — {pat?.name} ({rx.medicines.length} meds)
                  </option>
                );
              })}
            </select>

            <form onSubmit={handleCodeLookup} className="flex items-center gap-1.5">
              <input
                type="text"
                value={rxLookupCode}
                onChange={(e) => setRxLookupCode(e.target.value)}
                placeholder="Enter RX-2026-101"
                className="w-36 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 font-mono text-xs focus:border-[#0F766E] focus:outline-hidden"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-800 px-3 py-2 text-xs font-bold text-white hover:bg-slate-900 cursor-pointer"
              >
                Lookup
              </button>
            </form>

            <button
              type="button"
              onClick={() => setQrScanModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#CCFBF1] px-3.5 py-2 text-xs font-bold text-[#0F766E] hover:bg-[#14B8A6]/30 cursor-pointer"
            >
              <ScanLine className="h-4 w-4" />
              Scan Rx QR
            </button>
          </div>
        </div>
      </section>

      {/* Main Split: Nearby Stores + Medicine Comparator & Checkout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Nearby Local Pharmacies */}
        <section className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
              <Store className="h-4 w-4 text-[#0F766E]" />
              Nearby Pharmacies ({state.pharmacies.length})
            </h3>
            <span className="text-xs text-slate-500">Sorted by distance</span>
          </div>

          {state.pharmacies.map((store) => {
            const isSelected = selectedStore?.id === store.id;
            const totalMeds = activeRx?.medicines.length ?? 0;
            const availableMeds =
              activeRx?.medicines.filter((m) => {
                const inv = getStoreStock(store.id, m.medicineId);
                return inv && inv.stockStatus !== 'Out of Stock';
              }).length ?? 0;

            return (
              <div
                key={store.id}
                onClick={() => setSelectedPharmacyId(store.id)}
                className={`cursor-pointer rounded-2xl border bg-white p-4 transition shadow-2xs ${
                  isSelected
                    ? 'border-[#0F766E] ring-1 ring-[#0F766E] bg-[#CCFBF1]/15'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-extrabold text-[#0F172A]">
                        {store.name}
                      </h4>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          store.type === 'Govt. Jan Aushadhi'
                            ? 'bg-[#CCFBF1] text-[#0F766E]'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {store.type}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{store.address}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-[#F8FAFC] px-2.5 py-1 font-mono text-xs font-bold text-[#0F766E] border border-slate-200">
                    {store.distanceKm} km
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-slate-600">
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {store.isOpen ? 'Open' : 'Closed'} ({store.timings})
                    </span>
                    <span className="inline-flex items-center gap-0.5 font-bold text-amber-600">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {store.rating}
                    </span>
                  </div>

                  {totalMeds > 0 && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        availableMeds === totalMeds
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {availableMeds}/{totalMeds} Rx Items Ready
                    </span>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Phone className="h-3 w-3" />
                    {store.phone}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setRoutePreviewStore(store);
                    }}
                    className="inline-flex items-center gap-1 font-bold text-[#0F766E] hover:underline cursor-pointer"
                  >
                    <Navigation className="h-3 w-3" />
                    Route Preview ({store.deliveryEtaMins} min)
                  </button>
                </div>
              </div>
            );
          })}
        </section>

        {/* Generic Comparator + Order Fulfillment */}
        <section className="lg:col-span-7 space-y-5">
          {!activeRx ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
              No prescriptions available yet. Dispatch one from Doctor Console!
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#CCFBF1] px-2 py-0.5 font-mono text-xs font-bold text-[#0F766E]">
                      {activeRx.rxCode}
                    </span>
                    <span className="text-xs text-slate-500">
                      Patient: <strong className="text-[#0F172A]">{rxPatient?.name}</strong>
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Prescribed by {rxDoctor?.name} • Checking stock at{' '}
                    <strong className="text-[#0F766E]">{selectedStore?.name}</strong>
                  </p>
                </div>

                {/* Generic Toggle */}
                <button
                  type="button"
                  onClick={() => setUseGeneric((prev) => !prev)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    useGeneric
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-slate-200 bg-[#F8FAFC] text-slate-700'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {useGeneric
                    ? `Generic Salt Mode ON (Save ${totals.savingsPct}%)`
                    : 'Switch to Generic Salts'}
                </button>
              </div>

              {/* Savings Callout Banner */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-[#CCFBF1]/70 to-emerald-50 border border-[#14B8A6]/30 px-4 py-3 text-xs">
                <div className="flex items-center gap-2">
                  <Pill className="h-4 w-4 text-[#0F766E]" />
                  <span className="font-semibold text-[#0F172A]">
                    Generic Salt Savings Comparator: Branded Total{' '}
                    <span className="line-through text-slate-500">
                      ₹{totals.brandTotal}
                    </span>{' '}
                    vs Generic{' '}
                    <strong className="text-[#0F766E]">
                      ₹{totals.genericTotal}
                    </strong>
                  </span>
                </div>
                <span className="rounded-full bg-[#0F766E] px-2.5 py-0.5 font-bold text-white">
                  Save ₹{totals.savings} ({totals.savingsPct}%)
                </span>
              </div>

              {/* Medicines Table */}
              <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">
                        Prescribed Brand & Generic Salt
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        Branded vs Generic
                      </th>
                      <th className="px-3.5 py-2.5 font-semibold">
                        {selectedStore?.name} Stock
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeRx.medicines.map((med, i) => {
                      const inv = selectedStore
                        ? getStoreStock(selectedStore.id, med.medicineId)
                        : undefined;
                      const diff = med.brandPrice - med.genericPrice;
                      return (
                        <tr key={`${med.medicineId}-${i}`}>
                          <td className="px-3.5 py-3">
                            <p
                              className={`font-bold ${
                                useGeneric
                                  ? 'text-slate-400 line-through'
                                  : 'text-[#0F172A]'
                              }`}
                            >
                              {med.brandName}
                            </p>
                            <p className="text-[11px] font-semibold text-[#0F766E]">
                              Salt: {med.genericSalt}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {med.dosage} • {med.timing} • {med.duration}
                            </p>
                          </td>
                          <td className="px-3.5 py-3 font-mono">
                            <div className="flex items-center gap-2">
                              <span
                                className={
                                  useGeneric
                                    ? 'text-slate-400 line-through'
                                    : 'font-bold text-[#0F172A]'
                                }
                              >
                                ₹{med.brandPrice}
                              </span>
                              <span className="text-slate-400">→</span>
                              <span
                                className={`font-extrabold ${
                                  useGeneric ? 'text-[#0F766E]' : 'text-slate-600'
                                }`}
                              >
                                ₹{med.genericPrice}
                              </span>
                            </div>
                            <span className="text-[10px] font-bold text-emerald-700">
                              Save ₹{diff}
                            </span>
                          </td>
                          <td className="px-3.5 py-3">
                            {inv ? (
                              <StockBadge
                                status={inv.stockStatus}
                                qty={inv.quantity}
                              />
                            ) : (
                              <StockBadge status="In Stock" />
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Fulfillment Mode & Place Order */}
              <div className="mt-5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFulfillmentMode('Store Pickup')}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                        fulfillmentMode === 'Store Pickup'
                          ? 'border-[#0F766E] bg-white text-[#0F766E] shadow-2xs'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Store Pickup Reservation
                    </button>
                    <button
                      type="button"
                      onClick={() => setFulfillmentMode('Home Delivery')}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold cursor-pointer ${
                        fulfillmentMode === 'Home Delivery'
                          ? 'border-[#0F766E] bg-white text-[#0F766E] shadow-2xs'
                          : 'border-slate-200 bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Truck className="h-3.5 w-3.5" />
                      Home Delivery ({selectedStore?.deliveryEtaMins} mins)
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="text-[11px] text-slate-500">Payable Total</p>
                    <p className="font-mono text-xl font-extrabold text-[#0F766E]">
                      ₹{useGeneric ? totals.genericTotal : totals.brandTotal}
                    </p>
                  </div>
                </div>

                {fulfillmentMode === 'Home Delivery' && (
                  <div>
                    <label className="text-xs font-bold text-slate-700">
                      Delivery Address
                    </label>
                    <input
                      type="text"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F766E] py-3 text-sm font-bold text-white shadow-xs hover:bg-[#0d655e] cursor-pointer"
                >
                  <PackageCheck className="h-4 w-4" />
                  Confirm {fulfillmentMode} at {selectedStore?.name} (₹
                  {useGeneric ? totals.genericTotal : totals.brandTotal})
                </button>
              </div>
            </div>
          )}

          {/* Live Order Confirmation & Recent Orders */}
          {(latestOrder || state.pharmacyOrders.length > 0) && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0F172A]">
                <CheckCircle2 className="h-4 w-4 text-[#0F766E]" />
                Confirmed Pharmacy Orders
              </h3>
              <div className="mt-3 space-y-2.5">
                {state.pharmacyOrders.slice(0, 4).map((ord) => {
                  const store = state.pharmacies.find(
                    (p) => p.id === ord.pharmacyId
                  );
                  const pat = state.patients.find(
                    (p) => p.id === ord.patientId
                  );
                  return (
                    <div
                      key={ord.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-extrabold text-[#0F766E]">
                            {ord.orderCode}
                          </span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            {ord.status}
                          </span>
                          {ord.pickupPin && (
                            <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#0F172A] border border-slate-200">
                              Pickup PIN: {ord.pickupPin}
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-slate-700">
                          <strong>{pat?.name}</strong> • {store?.name} •{' '}
                          {ord.fulfillmentMode}
                          {ord.useGeneric ? ' (Generic Salt)' : ' (Branded)'}
                        </p>
                      </div>
                      <div className="text-right font-mono">
                        <p className="font-extrabold text-[#0F172A]">
                          ₹{ord.totalAmount}
                        </p>
                        {ord.savingsAmount > 0 && (
                          <p className="text-[10px] font-bold text-emerald-700">
                            Saved ₹{ord.savingsAmount}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Route Preview Modal */}
      {routePreviewStore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#0F766E]" />
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  Route to {routePreviewStore.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRoutePreviewStore(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Interactive SVG Hospital-to-Pharmacy Map Preview */}
            <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
              <svg viewBox="0 0 400 210" className="w-full h-48">
                <rect width="400" height="210" rx="12" fill="#F1F5F9" />
                {/* Grid Roads */}
                <path
                  d="M0 60 H400 M0 140 H400 M90 0 V210 M220 0 V210 M330 0 V210"
                  stroke="#CBD5E1"
                  strokeWidth="6"
                />
                <path
                  d="M0 60 H400 M0 140 H400 M90 0 V210 M220 0 V210 M330 0 V210"
                  stroke="#FFFFFF"
                  strokeWidth="3"
                />
                {/* Route Line */}
                <path
                  d={`M 200 105 L ${routePreviewStore.coordinates.x * 3.6} 105 L ${
                    routePreviewStore.coordinates.x * 3.6
                  } ${routePreviewStore.coordinates.y * 2}`}
                  fill="none"
                  stroke="#0F766E"
                  strokeWidth="4"
                  strokeDasharray="7 5"
                />
                {/* Hospital Pin */}
                <circle cx="200" cy="105" r="10" fill="#0F766E" />
                <text
                  x="200"
                  y="128"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="#0F172A"
                >
                  MediSync Hospital
                </text>
                {/* Pharmacy Pin */}
                <circle
                  cx={routePreviewStore.coordinates.x * 3.6}
                  cy={routePreviewStore.coordinates.y * 2}
                  r="9"
                  fill="#EF4444"
                />
                <text
                  x={routePreviewStore.coordinates.x * 3.6}
                  y={routePreviewStore.coordinates.y * 2 - 14}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="#0F172A"
                >
                  {routePreviewStore.name}
                </text>
              </svg>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-[#0F172A]">
                  {routePreviewStore.address}
                </p>
                <p className="text-slate-500">
                  Distance: <strong>{routePreviewStore.distanceKm} km</strong> • Est.{' '}
                  {Math.max(4, Math.round(routePreviewStore.distanceKm * 5))} mins drive
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoutePreviewStore(null)}
                className="rounded-xl bg-[#0F766E] px-4 py-2 font-bold text-white hover:bg-[#0d655e] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Simulated QR Scan Modal */}
      {qrScanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ScanLine className="h-4 w-4 text-[#0F766E]" />
                <h3 className="text-base font-extrabold text-[#0F172A]">
                  Scan Digital Rx QR Code
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQrScanModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-xs text-slate-500">
              Select a patient QR prescription below to simulate instant pharmacy scanner lookup:
            </p>

            <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
              {state.prescriptions.map((rx) => {
                const pat = state.patients.find((p) => p.id === rx.patientId);
                return (
                  <button
                    key={rx.id}
                    type="button"
                    onClick={() => {
                      setSelectedRxId(rx.id);
                      setQrScanModalOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-left hover:border-[#0F766E] hover:bg-[#CCFBF1]/25 cursor-pointer"
                  >
                    <div>
                      <p className="font-mono text-xs font-extrabold text-[#0F766E]">
                        {rx.rxCode}
                      </p>
                      <p className="text-xs font-bold text-[#0F172A]">
                        {pat?.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {rx.diagnosis}
                      </p>
                    </div>
                    <div className="rounded-lg bg-white p-1 border border-slate-200">
                      <QRCodeSVG value={rx.rxCode} size={42} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
