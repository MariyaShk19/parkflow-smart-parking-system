// ---------- Shared PARKFLOW data + prediction engine ----------
// Both the driver page (parkflow.html) and the admin dashboard
// (admin.html) load this one file, so there is a single source of
// truth for parking lots and how "predicted occupancy" is computed.

// Each lot has real-sounding basics (distance, capacity) plus a list
// of "peak hours" used to build a 24-hour busyness curve. No live
// sensors, no APIs — this stands in for hardware occupancy data that
// a real deployment would read from parking sensors.
const parkingData = {
  "Bandra Kurla Complex": [
    { name: "BKC Financial Centre Basement", distanceKm: 0.3, totalSpots: 220, peaks: [10, 18] },
    { name: "G Block Multi-level",            distanceKm: 0.6, totalSpots: 340, peaks: [10, 18] },
    { name: "MMRDA Grounds Open Lot",          distanceKm: 1.1, totalSpots: 500, peaks: [10, 18], base: 15 }
  ],
  "Andheri Station East": [
    { name: "Station Road Multi-level", distanceKm: 0.2, totalSpots: 150, peaks: [9, 19], base: 30 },
    { name: "Marol Naka Lot",           distanceKm: 0.9, totalSpots: 260, peaks: [9, 19], base: 25 },
    { name: "SEEPZ Approach Lot",       distanceKm: 1.4, totalSpots: 180, peaks: [9, 19], base: 15 }
  ],
  "Powai Tech Park": [
    { name: "Hiranandani Business Park Basement", distanceKm: 0.25, totalSpots: 200, peaks: [10, 18] },
    { name: "Powai Lake View Lot",                distanceKm: 0.8,  totalSpots: 150, peaks: [10, 18], base: 12 },
    { name: "IIT Junction Open Lot",              distanceKm: 1.3,  totalSpots: 300, peaks: [10, 18], base: 15 }
  ],
  "Phoenix Mall, Lower Parel": [
    { name: "Phoenix Mall Basement 1",       distanceKm: 0.1, totalSpots: 400, peaks: [13, 20] },
    { name: "Phoenix Mall Basement 2",       distanceKm: 0.15, totalSpots: 400, peaks: [13, 20] },
    { name: "High Street Phoenix Open Lot",  distanceKm: 0.5, totalSpots: 220, peaks: [13, 20], base: 18 }
  ],
  "Worli Sea Face": [
    { name: "Sea Face Promenade Lot",   distanceKm: 0.2, totalSpots: 120, peaks: [19], base: 15 },
    { name: "Worli Fort Approach Lot",  distanceKm: 0.6, totalSpots: 90,  peaks: [19], base: 12 },
    { name: "Annie Besant Road Lot",    distanceKm: 1.0, totalSpots: 160, peaks: [19], base: 10 }
  ]
};

// Builds a 24-value "% occupied per hour" curve: a base level plus a
// bump around each peak hour. This is our stand-in prediction model —
// deterministic on purpose, so results are explainable and repeatable
// in a demo.
function buildOccupancyCurve(peaks, base) {
  base = base !== undefined ? base : 20;
  const spread = 2.2;
  const peakHeight = 70;
  const curve = [];
  for (let hour = 0; hour < 24; hour++) {
    let value = base;
    peaks.forEach(peak => {
      const distance = Math.min(Math.abs(hour - peak), 24 - Math.abs(hour - peak));
      value += peakHeight * Math.exp(-(distance * distance) / (2 * spread * spread));
    });
    curve.push(Math.max(5, Math.min(97, Math.round(value))));
  }
  return curve;
}

// Reads the curve at a fractional hour (e.g. 18.5) by interpolating
// between the two nearest whole hours — smoother than snapping.
function occupancyAt(curve, fractionalHour) {
  const h = ((fractionalHour % 24) + 24) % 24;
  const lower = Math.floor(h);
  const upper = (lower + 1) % 24;
  const weight = h - lower;
  return curve[lower] * (1 - weight) + curve[upper] * weight;
}

function timeToFractionalHour(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h + m / 60;
}
