// Production uses elapsed milliseconds in campaign.js. Only the quest board
// needs calendar dates. Keep one formatter for the active town's home zone.
let cachedZone, cachedFormatter;
function calendarFormatter(zone) {
  if (typeof zone !== 'string' || !zone || /^[+-]/.test(zone)) return null;
  if (zone === cachedZone) return cachedFormatter;
  try {
    cachedFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone:zone, calendar:'gregory', numberingSystem:'latn',
      year:'numeric', month:'2-digit', day:'2-digit'
    });
    cachedZone = zone;
    return cachedFormatter;
  } catch {
    return null;
  }
}

export function validZone(zone) {
  return !!calendarFormatter(zone);
}

export function deviceZone() {
  // Resolve on demand so travel can be detected without reopening the game.
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return validZone(zone) ? zone : 'UTC';
  } catch {
    return 'UTC';
  }
}

export function homeCalendar(zone, now = Date.now()) {
  const formatter = calendarFormatter(zone);
  let day;
  if (formatter) {
    const parts = {};
    for (const {type,value} of formatter.formatToParts(now)) parts[type] = value;
    day = [parts.year.padStart(4,'0'),parts.month,parts.day].join('-');
  } else {
    day = new Date(now).toISOString().slice(0,10);
  }
  // Do calendar arithmetic on the extracted civil date. Home days can last
  // 23 or 25 hours, so subtracting elapsed hours from now would be wrong.
  const monday = new Date(day+'T00:00:00Z');
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay()+6)%7);
  return {day,week:monday.toISOString().slice(0,10)};
}

function storySeason(s) {
  const results = s.age?.results;
  if (results?.exchange) return 'winter';
  if (results?.lineBell) return 'autumn';
  if (results?.crewBell) return 'summer';
  if (results?.ironBell) return 'spring';
  if (s.car) return 'winter';
  if (s.second) return 'autumn';
  if (s.ending) return 'summer';
  return 'spring';
}

export function localLight(s, now = Date.now()) {
  const local = new Date(now);
  const hour = local.getHours();
  const minutes = hour*60 + local.getMinutes();
  const phase = hour < 5 || hour >= 20 ? 'night' :
    hour < 8 ? 'dawn' : hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'dusk';
  return {minutes,phase,season:storySeason(s)};
}
