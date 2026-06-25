import { randomUUID, createHash } from 'crypto';

export const randUUID = () => randomUUID();
export const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// SHA-256 hex digest — used to derive secure, non-reversible access hashes.
export const sha256 = (s) => createHash('sha256').update(String(s)).digest('hex');

// Derive the secret-verification hash for a health record from its
// unique Health ID + the patient's private credential (PIN / biometric token).
// Only the hash is ever stored, never the raw credential.
export const deriveAuthHash = (healthId, credential) =>
  sha256(`${healthId}::${credential}::sanjeevani-vault`);

// A short, ledger-style anchor hash shown in the UI to represent the record's
// immutable identity on the decentralised network.
export const ledgerAnchor = (healthId) => sha256(`anchor:${healthId}`).slice(0, 24).toUpperCase();

// Haversine distance in km between two lat/lng points.
export function distanceKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
