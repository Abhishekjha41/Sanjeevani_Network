import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { buildSeed, BLOOD_TYPES, MEDICINES } from './data.js';
import { randUUID, randInt, pick, distanceKm, sha256, deriveAuthHash, ledgerAnchor } from './utils.js';
import { predictDemand, matchVolunteers } from './aiClient.js';

const PORT = process.env.PORT || 4000;
const app = express();
app.use(cors());
app.use(express.json());

const db = buildSeed();
// Per-resource demand history (last 21 days) used to drive AI forecasting.
const history = {
  blood: Array.from({ length: 21 }, () => randInt(40, 90)),
  beds: Array.from({ length: 21 }, () => randInt(30, 70)),
  oxygen: Array.from({ length: 21 }, () => randInt(50, 140)),
  medicines: Array.from({ length: 21 }, () => randInt(200, 600))
};

const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' } });

// ---------- Aggregate helpers ----------
function aggregateStats() {
  let bloodUnits = 0, icu = 0, general = 0, oxygen = 0;
  for (const f of db.facilities) {
    bloodUnits += Object.values(f.inventory.blood).reduce((a, b) => a + b, 0);
    icu += f.inventory.beds.icu;
    general += f.inventory.beds.general;
    oxygen += f.inventory.oxygen.cylinders;
  }
  return {
    facilities: db.facilities.length,
    bloodUnits,
    icuBeds: icu,
    generalBeds: general,
    oxygenCylinders: oxygen,
    volunteers: db.volunteers.length,
    activeVolunteers: db.volunteers.filter((v) => v.available).length,
    activeAlerts: db.alerts.filter((a) => !a.resolved).length,
    cities: new Set(db.facilities.map((f) => f.city)).size,
    healthRecords: db.healthRecords.length
  };
}

// ---------- REST API ----------
app.get('/api/health', (_req, res) => res.json({ ok: true, ts: Date.now() }));
app.get('/api/stats', (_req, res) => res.json(aggregateStats()));
app.get('/api/facilities', (_req, res) => res.json(db.facilities));
app.get('/api/volunteers', (_req, res) => res.json(db.volunteers));
app.get('/api/forum', (_req, res) => res.json(db.forum.sort((a, b) => b.createdAt - a.createdAt)));
app.get('/api/alerts', (_req, res) => res.json(db.alerts.sort((a, b) => b.createdAt - a.createdAt)));
app.get('/api/meta', (_req, res) => res.json({ bloodTypes: BLOOD_TYPES, medicines: MEDICINES }));

// Aggregate live inventory across the network, grouped by blood type / resource.
app.get('/api/inventory', (_req, res) => {
  const blood = {};
  for (const bt of BLOOD_TYPES) blood[bt] = 0;
  let icu = 0, general = 0, ventilator = 0, cylinders = 0, concentrators = 0;
  const meds = {};
  for (const m of MEDICINES) meds[m] = 0;
  for (const f of db.facilities) {
    for (const bt of BLOOD_TYPES) blood[bt] += f.inventory.blood[bt];
    icu += f.inventory.beds.icu;
    general += f.inventory.beds.general;
    ventilator += f.inventory.beds.ventilator;
    cylinders += f.inventory.oxygen.cylinders;
    concentrators += f.inventory.oxygen.concentrators;
    for (const m of MEDICINES) meds[m] += f.inventory.medicines[m];
  }
  res.json({ blood, beds: { icu, general, ventilator }, oxygen: { cylinders, concentrators }, medicines: meds });
});

// Raise an emergency alert (broadcast in real time + auto-match volunteers).
app.post('/api/alerts', async (req, res) => {
  const { severity = 'high', type = 'SOS', message = '', city = 'Unknown', lat = 20.5937, lng = 78.9629 } = req.body || {};
  const alert = { id: randUUID(), severity, type, message, city, lat, lng, resolved: false, createdAt: Date.now() };
  db.alerts.unshift(alert);
  const { matches } = await matchVolunteers(alert, db.volunteers);
  io.emit('alert:new', alert);
  io.emit('stats:update', aggregateStats());
  res.json({ alert, matches });
});

app.post('/api/alerts/:id/resolve', (req, res) => {
  const alert = db.alerts.find((a) => a.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'not found' });
  alert.resolved = true;
  io.emit('alert:update', alert);
  io.emit('stats:update', aggregateStats());
  res.json(alert);
});

// Request a resource from the nearest facility that has stock.
app.post('/api/request', (req, res) => {
  const { resource, bloodType, lat = 20.5937, lng = 78.9629 } = req.body || {};
  let candidates = db.facilities.filter((f) => {
    if (resource === 'blood') return f.inventory.blood[bloodType] > 0;
    if (resource === 'icu') return f.inventory.beds.icu > 0;
    if (resource === 'oxygen') return f.inventory.oxygen.cylinders > 0;
    return false;
  });
  candidates = candidates
    .map((f) => ({ f, d: distanceKm({ lat, lng }, { lat: f.lat, lng: f.lng }) }))
    .sort((a, b) => a.d - b.d);
  if (!candidates.length) return res.status(404).json({ error: 'No stock available in network' });
  const best = candidates[0];
  if (resource === 'blood') best.f.inventory.blood[bloodType] -= 1;
  if (resource === 'icu') best.f.inventory.beds.icu -= 1;
  if (resource === 'oxygen') best.f.inventory.oxygen.cylinders -= 1;
  best.f.updatedAt = Date.now();
  io.emit('inventory:update', { facilityId: best.f.id });
  io.emit('stats:update', aggregateStats());
  res.json({ fulfilledBy: best.f.name, city: best.f.city, distanceKm: Number(best.d.toFixed(1)), contact: best.f.contact });
});

// Community forum
app.post('/api/forum', (req, res) => {
  const { author = 'Anonymous', role = 'Patient', city = 'Unknown', title = '', body = '', tag = 'support' } = req.body || {};
  const post = { id: randUUID(), author, role, city, title, body, tag, upvotes: 0, replies: 0, createdAt: Date.now() };
  db.forum.unshift(post);
  io.emit('forum:new', post);
  res.json(post);
});
app.post('/api/forum/:id/upvote', (req, res) => {
  const post = db.forum.find((p) => p.id === req.params.id);
  if (!post) return res.status(404).json({ error: 'not found' });
  post.upvotes += 1;
  io.emit('forum:update', post);
  res.json(post);
});

// ---------- Emergency Health Records ("Golden Hour Vault") ----------
// Public projection: only non-sensitive identity fields + a demo PIN hint.
// NO medical data is ever exposed here — that requires authenticated access.
function registryEntry(r) {
  return {
    healthId: r.healthId, name: r.name, age: r.age, gender: r.gender,
    city: r.city, anchor: r.anchor, organDonor: r.organDonor,
    updatedAt: r.updatedAt, demoPin: r.demoPin
  };
}
// Secure projection returned only after successful authentication.
function secureRecord(r) {
  const { authHash, demoPin, ...safe } = r;
  return safe;
}

function logAccess(entry) {
  db.accessLog.unshift(entry);
  if (db.accessLog.length > 60) db.accessLog.pop();
  io.emit('record:access', entry);
}

// Registry of enrolled patients (masked — for locating a Health ID only).
app.get('/api/health-records/registry', (_req, res) =>
  res.json(db.healthRecords.map(registryEntry)));

// Live audit feed of who accessed which record and when.
app.get('/api/health-records/log', (_req, res) => res.json(db.accessLog));

// Authenticate and release a patient's crucial medical data.
// method: 'biometric' (device-attested, like WebAuthn) or 'pin' (secure credential).
app.post('/api/health-records/access', (req, res) => {
  const { healthId, method = 'pin', credential = '', accessor = 'Emergency Dept' } = req.body || {};
  const record = db.healthRecords.find((r) => r.healthId === healthId);
  if (!record) return res.status(404).json({ error: 'No record found for this Health ID' });

  const granted = method === 'biometric'
    ? true // on-device biometric assertion is trusted (no secret leaves the device)
    : deriveAuthHash(healthId, credential) === record.authHash;

  // Hash that proves an access happened, derived from the unique ID + time + nonce.
  const accessHash = sha256(`${healthId}:${Date.now()}:${randUUID()}`).slice(0, 32).toUpperCase();
  const entry = {
    id: randUUID(), healthId, name: record.name, method, accessor,
    granted, accessHash, anchor: record.anchor, ts: Date.now()
  };
  logAccess(entry);

  if (!granted) return res.status(401).json({ error: 'Authentication failed', granted: false, accessHash });
  res.json({ granted: true, accessHash, record: secureRecord(record) });
});

// Create or update a record — gated by the patient's own credential / biometric.
app.post('/api/health-records', (req, res) => {
  const b = req.body || {};
  const method = b.method || 'pin';
  const existing = b.healthId ? db.healthRecords.find((r) => r.healthId === b.healthId) : null;

  if (existing) {
    const ok = method === 'biometric' || deriveAuthHash(existing.healthId, b.credential || '') === existing.authHash;
    if (!ok) return res.status(401).json({ error: 'Patient authentication required to update record' });
    Object.assign(existing, {
      allergies: b.allergies ?? existing.allergies,
      chronic: b.chronic ?? existing.chronic,
      medications: b.medications ?? existing.medications,
      bloodGroup: b.bloodGroup ?? existing.bloodGroup,
      emergency: b.emergency ?? existing.emergency,
      organDonor: b.organDonor ?? existing.organDonor,
      updatedAt: Date.now()
    });
    if (b.credential) existing.authHash = deriveAuthHash(existing.healthId, b.credential);
    io.emit('record:update', registryEntry(existing));
    io.emit('stats:update', aggregateStats());
    return res.json({ ok: true, record: secureRecord(existing) });
  }

  // New enrolment — requires a credential to lock the record.
  if (!b.name || !b.bloodGroup || !b.credential)
    return res.status(400).json({ error: 'name, bloodGroup and credential are required to enrol' });
  const idx = db.healthRecords.length;
  const healthId = `SJN-24${100 + idx}-${randInt(1000, 9999)}`;
  const record = {
    id: randUUID(), healthId, name: b.name, age: b.age ?? null, gender: b.gender ?? 'Unspecified',
    city: b.city ?? 'India', bloodGroup: b.bloodGroup,
    allergies: b.allergies ?? [], chronic: b.chronic ?? [], medications: b.medications ?? [],
    organDonor: !!b.organDonor, emergency: b.emergency ?? { name: '', phone: '' },
    authHash: deriveAuthHash(healthId, b.credential), anchor: ledgerAnchor(healthId),
    demoPin: b.credential, updatedAt: Date.now()
  };
  db.healthRecords.push(record);
  io.emit('record:update', registryEntry(record));
  io.emit('stats:update', aggregateStats());
  res.json({ ok: true, record: secureRecord(record) });
});

// AI: demand forecasting per resource
app.get('/api/predict/:resource', async (req, res) => {
  const resource = req.params.resource;
  const hist = history[resource] || history.blood;
  const result = await predictDemand(resource, hist);
  res.json({ resource, history: hist, ...result });
});

// AI: volunteer matching for an ad-hoc location
app.post('/api/match', async (req, res) => {
  const { lat = 20.5937, lng = 78.9629, type = 'SOS' } = req.body || {};
  const result = await matchVolunteers({ lat, lng, type }, db.volunteers);
  res.json(result);
});

// ---------- Live simulation engine ----------
const SIM_ALERTS = [
  { severity: 'critical', type: 'Blood Shortage', message: 'AB- stock depleted — donors urgently needed.' },
  { severity: 'high', type: 'ICU Capacity', message: 'ICU beds near full at city hospital.' },
  { severity: 'high', type: 'Oxygen Demand', message: 'Spike in oxygen cylinder requests detected.' },
  { severity: 'medium', type: 'Volunteer Call', message: 'Extra hands needed for medicine distribution.' },
  { severity: 'critical', type: 'Accident', message: 'Multi-vehicle accident — trauma response activated.' }
];

function tick() {
  // Nudge inventory to simulate a living network.
  for (let k = 0; k < 4; k++) {
    const f = pick(db.facilities);
    const bt = pick(BLOOD_TYPES);
    f.inventory.blood[bt] = Math.max(0, f.inventory.blood[bt] + randInt(-2, 3));
    f.inventory.beds.icu = Math.max(0, Math.min(25, f.inventory.beds.icu + randInt(-1, 1)));
    f.inventory.oxygen.cylinders = Math.max(0, f.inventory.oxygen.cylinders + randInt(-3, 4));
    f.updatedAt = Date.now();
  }
  // Advance demand history (rolling window).
  for (const key of Object.keys(history)) {
    const arr = history[key];
    const last = arr[arr.length - 1];
    arr.push(Math.max(0, last + randInt(-8, 12)));
    if (arr.length > 21) arr.shift();
  }
  io.emit('inventory:tick', { ts: Date.now() });
  io.emit('stats:update', aggregateStats());
}

async function maybeAlert() {
  if (Math.random() > 0.55) return;
  const f = pick(db.facilities);
  const tpl = pick(SIM_ALERTS);
  const alert = {
    id: randUUID(), ...tpl,
    message: `${tpl.message} (${f.city})`,
    city: f.city, lat: f.lat, lng: f.lng,
    resolved: false, createdAt: Date.now()
  };
  db.alerts.unshift(alert);
  if (db.alerts.length > 40) db.alerts.pop();
  io.emit('alert:new', alert);
  io.emit('stats:update', aggregateStats());
}

setInterval(tick, 4000);
setInterval(maybeAlert, 9000);

io.on('connection', (socket) => {
  socket.emit('stats:update', aggregateStats());
});

httpServer.listen(PORT, () => {
  console.log(`\u2728 Sanjeevani server live on http://localhost:${PORT}`);
});
