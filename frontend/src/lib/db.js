import Dexie from 'dexie';

const db = new Dexie('SymptomNavDB');

db.version(1).stores({
  cases: '++id, severity, action, synced, created_at',
});

export async function saveCase(data) {
  return db.cases.add({
    symptoms: data.symptoms,
    severity: data.severity,
    action: data.action,
    red_flags: data.red_flags,
    explanation: data.explanation,
    answers: data.answers ?? [],   // follow-up Q&A pairs [{question, answer}]
    language: data.language ?? 'en',
    synced: data.synced ?? false,
    created_at: new Date().toISOString(),
  });
}

export async function getPendingCases() {
  return db.cases.where('synced').equals(0).toArray();
}

export async function markCaseSynced(id) {
  return db.cases.update(id, { synced: true });
}

export async function getRecentCases(limit = 100) {
  const all = await db.cases.orderBy('created_at').reverse().limit(limit).toArray();
  return all;
}

export async function deleteCase(id) {
  return db.cases.delete(id);
}

export async function clearAllCases() {
  return db.cases.clear();
}

export default db;
