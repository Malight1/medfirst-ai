// Small-number protection. A day with only one or two checks in a state could point at a person,
// so any (day, state) group below k is removed before data leaves the server.
export function suppressSmall(rows, k = 3) {
  const counts = new Map();
  for (const r of rows) {
    const key = `${r.day}|${r.state}`;
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return rows.filter((r) => counts.get(`${r.day}|${r.state}`) >= k);
}
