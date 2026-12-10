# CivicPulse — Neighborhood Micro-Issue & Community Resource Hub
> **Live Demo:** https://civicpulse-pink.vercel.app


> **Built for the Peninsula Innovation Hackathon** (`peninsula-innovation-hackathon.devpost.com`)

**CivicPulse** is an offline-first neighborhood micro-issue reporting, transparent priority triage, and community mutual-aid platform. It empowers residents, students, and local volunteers to report everyday civic friction points—from potholes and dark park trails to blocked bike lanes and senior grocery requests—and automatically routes them to the right municipal department or volunteer group with full public accountability.

---

## The Problem

Everyday neighborhood problems—a pothole on a school bike route, three broken streetlights along a walking trail, or a mobility-limited neighbor needing a weekend grocery run—often fall through the cracks:

1. **Fragmented Reporting Channels:** Residents rarely know whether an issue belongs to Public Works, Utilities, Transportation, Parks & Recreation, or a local mutual-aid network.
2. **Opaque Prioritization:** Traditional 311 portals are "black boxes." Neighbors submit a ticket and never see why one issue gets fixed in 24 hours while a hazardous intersection waits weeks.
3. **Connectivity Dead Zones:** Many real-world issues occur in parks, underpasses, or residential dead zones where mobile data drops out mid-report.
4. **No Shared Civic Memory:** Neighborhood associations and student volunteers lack a lightweight, exportable dataset to bring to city council meetings or organize weekend block cleanups.

---

## Our Solution

**CivicPulse** unifies civic reporting and community mutual aid into a single, fast, zero-friction web application:

- **Interactive Vector Neighborhood Map:** A custom, responsive SVG neighborhood map with clickable, color-coded category pins, live filter chips, pulsing critical-priority alerts, and direct "Drop Pin to Report" coordinate placement.
- **Offline-First Issue Reporting:** Residents can file reports with a 1–5 severity rating, category, click-to-place map pin, and photo attachment preview. If the device goes offline (or if a judge toggles the built-in **Offline Simulator**), reports are safely persisted in a `localStorage` queue and automatically sync upon reconnection.
- **Transparent Priority Triage Engine:** Every report is deterministically scored in real time using an auditable formula:
  $$\text{Priority Score} = (\text{Severity} \times 12) + \min(\text{Upvotes} \times 2,\; 30) + \min(\text{AgeDays} \times 1.5,\; 18) + \text{SafetyUrgencyBonus}$$
  where `SafetyUrgencyBonus` adds `+8` points for high-severity (`>= 4`) physical hazards in Infrastructure, Streetlights, or Park Safety. Each issue is automatically routed to the appropriate Municipal Department or Volunteer Network with a target SLA.
- **Impact Dashboard & Open Data Export:** Tracks resolved vs. open issues, community resolution rate, average response time, category progress, and department workload—with one-click **CSV** and **JSON** community report exports.

---

## Core Feature Walkthrough (for Judges)

1. **Explore the Interactive Neighborhood Map (`Neighborhood Map` tab)**
   - Toggle the live category filter chips (**Infrastructure**, **Streetlights**, **Transit / Bike**, **Park Safety**, **Mutual Aid**) and the **Show resolved pins** checkbox.
   - Click any pin on the SVG map to inspect its photo, transparent Priority Score breakdown bar, routed department + SLA, and status controls.
   - Click **Drop Pin to Report**, then click anywhere on the map to pre-fill exact SVG coordinates and neighborhood zone into the report modal.

2. **Submit a Report & Test the Offline-First Queue**
   - Click the **Online Sync** pill in the top-right header to toggle **Offline (Simulated)** mode.
   - Click **+ Report an Issue**, choose a category and severity (1–5), click the embedded mini-map to place a pin, optionally attach an image file to see the instant preview, and observe the live **Auto-Triage Preview** before submitting.
   - Submit the report to see it tagged **Queued Offline** and stored in `localStorage`.
   - Click **Go Back Online & Sync** to watch the offline queue flush automatically into the synced store.

3. **Upvote & Triage on the Community Board (`Triage Board` tab)**
   - Search by keyword, street, or department, or filter by status/category.
   - Click **Vote** on any issue to see its upvote points and Priority Score recalculate and re-rank live.
   - Advance an issue from **Open → In Progress → Resolve** to simulate municipal/volunteer dispatch.

4. **Inspect Metrics & Export Open Data (`Impact Dashboard` tab)**
   - Review live KPI cards (Resolved vs. Active, Resolution Rate %, Average Response Time, Resident Endorsements), category progress bars, and department routing workload.
   - Click **Export CSV Report** or **Export JSON Report** to download a complete, triage-enriched neighborhood report.

---

## Tech Stack & Tools

- **Frontend:** React 19, TypeScript 5.8, Vite 6
- **Icons & Styling:** Lucide React, custom CSS design system (zero external UI framework bloat)
- **State & Offline Storage:** React Hooks + `localStorage` offline queue with `navigator.onLine` listeners
- **Automated Testing:** Vitest 3 (unit tests for priority scoring, caps, department routing, sorting, impact metrics, and CSV/JSON export escaping)

---

## Setup & Local Verification

### Prerequisites
- Node.js 20+ and npm

### Install & Run Locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (typically `http://localhost:5173`).

### Run Unit Tests
```bash
npm test
```

### Production Build
```bash
npm run build
```

*(On Windows PowerShell with restricted execution policies, use `npm.cmd install`, `npm.cmd test`, and `npm.cmd run build`.)*

---

## Known Limitations & Future Roadmap

- **Client-Side Persistence Only:** In this hackathon prototype, issues and offline queues persist in browser `localStorage` rather than a multi-user backend database. Future versions can connect the existing sync queue directly to a PostGIS/Supabase API or municipal Open311 endpoints.
- **Stylized Neighborhood Vector Map:** Uses a fast, zero-API-key custom SVG map of the Peninsula neighborhood so it works 100% offline without external tile servers. Production deployments can layer OpenStreetMap/Mapbox tiles with cached offline vector packs.
- **Authentication & Moderation:** Resident accounts, duplicate-issue clustering, and verified municipal responder logins are scoped for post-hackathon rollout.
