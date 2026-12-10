# MediSync HMS — Real-Time Hospital Management System

> **Live Demo:** [https://medisync-hms.vercel.app](https://medisync-hms.vercel.app)

**MediSync HMS** is a full-stack, real-time Hospital Management System built with React, TypeScript, Tailwind CSS, and a hybrid **Supabase Realtime + Zero-Config `localStorage`/`BroadcastChannel`** synchronization engine. Designed around realistic Indian clinical workflows, it connects **Patient Portal**, **Online Ticket Counter**, **Doctor Console**, **Laboratory System**, and **Nearby Medical Stores** with sub-second cross-tab and multi-module state updates.

---

## System Architecture & Real-Time Flow

```mermaid
flowchart LR
    P["1. Patient Portal<br/>(Online Booking, Live Token, QR Vault)"] -->|Book Token| S["MediSync Hybrid Sync Engine<br/>(BroadcastChannel + localStorage<br/>/ Optional Supabase Realtime)"]
    T["2. Ticket Counter<br/>(Walk-In, Triage, Display Board)"] <-->|Emergency Jump & Queue State| S
    S <-->|Call Next Patient & Vitals| D["3. Doctor Console<br/>(Queue + E-Prescription Builder)"]
    D -->|1-Click Dispatch: Ordered Tests| L["4. Laboratory System<br/>(Sample Pending → Processing → Report Ready)"]
    L -->|Publish Report| P
    D -->|1-Click Dispatch: QR Rx| P
    D -->|1-Click Dispatch: QR Rx| M["5. Nearby Medical Store<br/>(Stock Check + Generic Salt Savings)"]
    P -->|Scan / Lookup RX Code| M
```

### Hybrid Real-Time Sync Engine
- **Zero-Config Out-of-the-Box Mode:** Powered by browser `BroadcastChannel` (`medisync_hms_sync_v1`), `storage` events, and persistent `localStorage` (`medisync_hms_state_v1`). Open the app in two or more browser tabs (e.g., Tab 1 as *Patient Portal*, Tab 2 as *Ticket Counter*, Tab 3 as *Doctor Console*, Tab 4 as *Laboratory System*, Tab 5 as *Nearby Medical Store*) to see instant cross-tab updates without any backend setup.
- **Optional Supabase Cloud Realtime Mode:** Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` and run `/supabase/schema.sql` in your Supabase SQL Editor to enable PostgreSQL persistence and multi-device `postgres_changes` subscriptions.

---

## Core Modules & End-to-End Workflows

0. **Public Hospital Landing Page & Role-Based Login (RBAC)**
   - **Landing Page:** Live hospital pulse strip (currently serving token, active OPDs, waiting queue, avg wait ETA), specialist & department preview with consultation fees and room numbers, 6-module capability showcase, 4-step clinical workflow, and trust/ABHA compliance strip.
   - **Unified RBAC Login:** Role-based login modal for **Patient**, **Doctor**, and **Admin** with one-click demo credential autofill, `localStorage` session persistence, `BroadcastChannel` cross-tab session sync, and role-scoped navigation.

1. **Patient Portal**
   - **Smart Symptom Triage:** Typing symptoms (e.g., *"Chest pain & high BP"*, *"Right knee joint pain"*, *"Child fever"*) automatically suggests the target department and triage priority.
   - **Online Appointment Booking:** Select Department, Specialist Doctor (with fee, qualification, rating, and room number), Date, Time Slot, and Consultation Mode (**In-Person OPD** or **Online Video Meet**).
   - **Live OPD Token Tracker:** Real-time display of `Currently Serving` token, patient's active token number, queue position, dynamic estimated waiting time, and video room lobby access.
   - **Digital Health Vault & QR Prescriptions:** View past prescriptions with scannable QR codes (`qrcode.react`) and view/download published diagnostic lab reports.

2. **Online Ticket Counter (Reception Desk)**
   - **Unified Queue Control:** Combines **Online Bookings** and **Walk-In Offline Patients** in one command center.
   - **Priority Triage Engine:** Tag or escalate patients as `Normal`, `Senior Citizen`, or `Emergency` — `Emergency` tokens automatically jump to the front of the waiting queue.
   - **Live Waiting Room Display Board & QR Slips:** TV-style waiting room board + printable QR token slip modal.

3. **Doctor Console**
   - **Live Assigned Queue & "Call Next Patient":** One click transitions the highest-priority waiting patient to `In Consultation`, instantly updating Patient Portal and Ticket Counter displays.
   - **Digital Prescription Builder:** Edit patient vitals (BP, Pulse, Temp, SpO2), enter clinical diagnosis, multi-select diagnostic lab tests, and prescribe medicines linked to the generic salt database.
   - **1-Click Dispatch:** Saving a prescription simultaneously creates a QR Digital Prescription in the Patient Vault, pushes ordered lab tests into the Laboratory queue (`Sample Pending`), and completes the OPD token.

4. **Laboratory System**
   - **Auto-Populated & Walk-In Orders:** Receives test orders directly from Doctor prescriptions alongside manual walk-in lab entries.
   - **3-Stage Diagnostic Pipeline:** `Sample Pending` → `Processing` → `Report Ready`.
   - **Interactive Lab Report Entry Modal:** Technicians enter parameter readings against reference ranges with live automatic `Normal` / `High` / `Low` flagging and publish directly to the Patient Portal.

5. **Nearby Medical Store**
   - **4 Seeded Local Pharmacies:** *Jan Aushadhi Kendra*, *Apollo Pharmacy*, *MedPlus Health*, and *Wellness Forever* with distance, timings, contact info, real-time medicine stock (`In Stock`, `Low Stock`, `Out of Stock`), and an interactive SVG hospital-to-pharmacy route preview.
   - **Prescription ID / QR Lookup:** Select or scan any Rx code (`RX-2026-101`, `RX-2026-102`, or newly dispatched prescriptions).
   - **Generic Salt Comparator:** Side-by-side branded vs. generic salt pricing with percentage savings (e.g., *Augmentin 625 Duo ₹220 → Amoxycillin + Clavulanic Acid Generic ₹48*), 1-click generic switch, and **Store Pickup Reservation** (with Pickup PIN) or **Home Delivery** checkout.

6. **Admin Console**
   - **Live Hospital KPIs:** Total tokens issued, waiting vs. completed throughput, active emergencies, average wait time, and estimated OPD fee revenue (`₹`).
   - **Doctor & OPD Slot Management:** Add new specialists, edit consultation fees/rooms/status (`Available`, `In OPD`, `On Break`, `On Leave`), and toggle individual OPD time slots live across the Landing Page and Patient Portal.
   - **Live Activity & Safe Reset:** Real-time OPD/Lab/Pharmacy event feed and confirmation-guarded demo data reset.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4
- **Icons & QR:** `lucide-react`, `qrcode.react`
- **Database & Realtime:** `@supabase/supabase-js` + PostgreSQL (`/supabase/schema.sql`) + `BroadcastChannel` / `localStorage` fallback
- **Deployment:** Vercel (`vercel.json` SPA rewrites)

---

## Local Installation & Running

```bash
# 1. Clone the repository
git clone https://github.com/itsmohit2307-glitch/hms.git
cd hms

# 2. Install dependencies
npm install

# 3. Start the development server (works immediately with zero config)
npm run dev

# 4. Build for production
npm run build
```

### Optional: Enable Supabase Cloud Realtime
1. Create a free project on [Supabase](https://supabase.com).
2. Open the **SQL Editor** and execute the migration script in [`supabase/schema.sql`](./supabase/schema.sql).
3. Copy `.env.example` to `.env.local` and fill in your credentials:
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
4. Restart the dev server or set the same environment variables in Vercel Project Settings.
