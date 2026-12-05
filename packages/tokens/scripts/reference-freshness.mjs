const maximumAgeDays = 90;
const millisecondsPerDay = 24 * 60 * 60 * 1000;

function calendarDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().startsWith(value)
    ? timestamp : null;
}

export function evaluateReferenceFreshness({ observedAt, sources, figmaEvidence, review }) {
  const observedDay = calendarDay(observedAt?.slice(0, 10));
  const references = [
    {
      id: 'spec',
      name: sources.spec.name,
      lastVerifiedAt: sources.spec.retrievedAt,
      attempt: review?.normative,
    },
    {
      id: 'figma',
      name: sources.figma.name,
      pinnedVersion: sources.figma.version,
      verifiedVersion: figmaEvidence?.source?.version ?? null,
      lastVerifiedAt: figmaEvidence?.source?.verifiedAt,
      attempt: review?.figma,
    },
  ].map(({ attempt, ...reference }) => {
    const verifiedDay = calendarDay(reference.lastVerifiedAt);
    const attemptDay = calendarDay(review?.reviewedAt);
    const validDates = observedDay !== null && verifiedDay !== null && attemptDay !== null
      && verifiedDay <= observedDay && attemptDay <= observedDay && attemptDay >= verifiedDay;
    const ageDays = validDates ? Math.floor((observedDay - verifiedDay) / millisecondsPerDay) : null;
    const overdue = ageDays === null ? null : ageDays > maximumAgeDays;
    const versionMatches = reference.id !== 'figma' || reference.verifiedVersion === reference.pinnedVersion;
    const status = !validDates ? 'invalid'
      : !versionMatches || attempt?.status !== 'reviewed' ? 'unverified'
        : overdue ? 'overdue' : 'reviewed';
    return {
      ...reference,
      lastVerifiedAt: reference.lastVerifiedAt ?? null,
      latestAttemptAt: review?.reviewedAt ?? null,
      ageDays,
      overdue,
      status,
      reason: !validDates
        ? 'Review dates are missing, invalid, in the future, or precede verified evidence.'
        : !versionMatches
          ? `Pinned kit ${reference.pinnedVersion} does not match verified snapshot ${reference.verifiedVersion ?? 'unknown'}.`
          : attempt?.reason ?? 'No completed source review is recorded.',
    };
  });
  return {
    observedAt,
    maximumAgeDays,
    status: references.every((reference) => reference.status === 'reviewed')
      ? 'current' : 'attention-required',
    references,
  };
}

export function renderReferenceFreshnessSummary(report) {
  if (report.status === 'unavailable') {
    return `\n## Published reference evidence\n\n**Review outcome:** \`unavailable\`. ${report.error}\n`;
  }
  const cell = (value) => String(value ?? 'unknown').replaceAll('|', '\\|').replace(/[\r\n]+/g, ' ');
  return [
    '',
    '## Published reference evidence',
    '',
    `**Review outcome:** \`${report.status}\`. Evidence older than ${report.maximumAgeDays} days needs review.`,
    'Git freshness and reference review are separate: a current Git scope does not verify a design document or Figma release.',
    '',
    '| Reference | Status | Last verified | Age (days) | Latest attempt | Reason |',
    '| --- | --- | --- | ---: | --- | --- |',
    ...report.references.map((reference) => `| ${[
      reference.name, reference.status, reference.lastVerifiedAt, reference.ageDays,
      reference.latestAttemptAt, reference.reason,
    ].map(cell).join(' | ')} |`),
    '',
  ].join('\n');
}
