// Thin client to the Python AI service with a graceful in-process fallback,
// so the platform keeps working even if the AI microservice is offline.
const AI_URL = process.env.AI_URL || 'http://127.0.0.1:5001';

async function callAI(path, body) {
  const res = await fetch(`${AI_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(4000)
  });
  if (!res.ok) throw new Error(`AI ${path} -> ${res.status}`);
  return res.json();
}

// --- Fallback heuristics (used only if the Python service is unreachable) ---
function fallbackForecast(history) {
  const n = history.length;
  const xs = history.map((_, i) => i);
  const ys = history;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (xs[i] - mx) * (ys[i] - my); den += (xs[i] - mx) ** 2; }
  const slope = den === 0 ? 0 : num / den;
  const intercept = my - slope * mx;
  const forecast = [];
  for (let i = 0; i < 7; i++) {
    forecast.push(Math.max(0, Math.round(intercept + slope * (n + i))));
  }
  const next = forecast[0];
  const last = ys[n - 1];
  const risk = next > last * 1.25 ? 'high' : next > last * 1.05 ? 'medium' : 'low';
  return { forecast, slope: Number(slope.toFixed(2)), risk, source: 'fallback' };
}

function fallbackMatch(alert, volunteers) {
  return volunteers
    .map((v) => {
      const dLat = (alert.lat - v.lat) * 111;
      const dLng = (alert.lng - v.lng) * 111;
      const dist = Math.sqrt(dLat * dLat + dLng * dLng);
      const score = Math.max(0, 100 - dist * 2) * (v.available ? 1 : 0.3) * (v.verified ? 1 : 0.7);
      return { ...v, distanceKm: Number(dist.toFixed(1)), matchScore: Math.round(score) };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 5);
}

export async function predictDemand(resource, history) {
  try {
    return await callAI('/predict', { resource, history });
  } catch {
    return { resource, ...fallbackForecast(history) };
  }
}

export async function matchVolunteers(alert, volunteers) {
  try {
    return await callAI('/match', { alert, volunteers });
  } catch {
    return { matches: fallbackMatch(alert, volunteers), source: 'fallback' };
  }
}
