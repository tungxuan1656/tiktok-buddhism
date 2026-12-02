export function verifyScheduledRow(rows, expected) {
  const normalize = value => value.normalize('NFC').replace(/\s+/g, ' ').trim();
  const caption = normalize(expected.description);
  const matching = rows.filter(row => !expected.existing.includes(row.path) &&
    row.path.startsWith(`/@${expected.account}/`) && normalize(row.caption) === caption);
  if (matching.length !== 1) return 'post_unconfirmed';
  const [row] = matching;
  const date = normalize(row.date).replace(/ \(GMT\+7\) Saigon$/, '');
  if (!row.scheduled || !expected.dates.includes(date)) return 'schedule_unconfirmed';
  return row.visibility === 'Everyone' ? 'scheduled' : 'privacy_unconfirmed';
}
