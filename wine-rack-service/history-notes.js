import {DurableObject} from 'cloudflare:workers';

// One shared cellar, with an independent revision for each event. Keep a
// revision after clearing the text so an old editor can't resurrect a note.
export class HistoryNotes extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    ctx.blockConcurrencyWhile(async () => {
      this.sql.exec(`CREATE TABLE IF NOT EXISTS notes (
        entryId TEXT PRIMARY KEY, wineId TEXT, date TEXT, type TEXT,
        text TEXT NOT NULL, revision INTEGER NOT NULL
      )`);
    });
  }

  list() {
    return this.sql.exec('SELECT * FROM notes ORDER BY rowid DESC').toArray();
  }

  save({entryId, wineId, date, type}, text, revision) {
    return this.ctx.storage.transactionSync(() => {
      const [prior] = this.sql.exec('SELECT * FROM notes WHERE entryId = ?', entryId);
      if (prior?.text === text) return prior; // Retry after a lost response.
      if ((prior?.revision ?? 0) !== revision || (!prior && !text)) return null;
      return this.sql.exec(`INSERT OR REPLACE INTO notes (entryId, wineId, date, type, text, revision)
        VALUES (?, ?, ?, ?, ?, ?) RETURNING *`, entryId, wineId, date, type, text, revision + 1).one();
    });
  }
}

// Transaction IDs are spreadsheet row formulas. Identify events by their
// recorded fields instead. The tracker returns same-day rows newest first,
// so number identical events from the oldest to keep keys stable on append.
export function identifyHistory(history) {
  const events = new Map();
  for (const source of ['transactions', 'tastings']) {
    const rows = history[source];
    const counts = new Map();
    for (let i = rows.length - 1; i >= 0; i--) {
      const entry = rows[i];
      const key = JSON.stringify([source, entry.wineId || entry.title, entry.date, entry.type, entry.quantity]);
      const occurrence = counts.get(key) ?? 0;
      counts.set(key, occurrence + 1);
      entry.entryId = key + ':' + occurrence;
      events.set(entry.entryId, entry);
    }
  }
  return events;
}

export function attachNotes(wines, notes) {
  const byWine = new Map();
  for (const {entryId, wineId, date, type, text} of notes) {
    if (!text || !wineId) continue;
    if (!byWine.has(wineId)) byWine.set(wineId, []);
    byWine.get(wineId).push({entryId, date, type, text});
  }
  for (const wine of wines) wine.historyNotes = byWine.get(wine.id) ?? [];
}
