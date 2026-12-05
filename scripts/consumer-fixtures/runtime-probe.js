'use client';
import { createElement as h, useEffect, useState, version } from 'react';
import { TimeInput } from '@m3-ui/ui/time-picker';

export default function RuntimeProbe() {
  const [hydrated, setHydrated] = useState(false);
  const [time, setTime] = useState({ hour: 9, minute: 30 });
  const [changes, setChanges] = useState([]);
  useEffect(() => setHydrated(true), []);
  return h('section', {},
    h('span', { 'data-runtime-version': version, 'data-hydrated': String(hydrated) }, version),
    h(TimeInput, { value: time, onChange(value) { setTime(value); setChanges((current) => [...current, value]); } }),
    h('output', { 'data-callback-count': '' }, String(changes.length)),
    h('output', { 'data-last-change': '' }, JSON.stringify(changes.at(-1) ?? null)));
}
