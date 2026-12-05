import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { useListDetail, type UseListDetailOptions } from './index';
import { calculateWindowAdaptiveInfo } from './layout/core';

function SelectionProbe({
  options,
}: {
  options: UseListDetailOptions<string | number>;
}) {
  const controller = useListDetail(options);
  return (
    <output>
      {JSON.stringify({
        selectedKey: controller.selectedKey,
        canGoBack: controller.canGoBack,
        value: controller.scaffoldProps.value,
      })}
    </output>
  );
}

function snapshot(options: UseListDetailOptions<string | number>) {
  const markup = renderToString(<SelectionProbe options={options} />);
  return JSON.parse(
    markup.replace(/^<output>|<\/output>$/g, '').replaceAll('&quot;', '"'),
  );
}

describe('public list/detail selection contract during server rendering', () => {
  it('defaults to the list and initializes detail without selection callbacks', () => {
    const requests: Array<string | number | null> = [];
    const onSelectionChange = (key: string | number | null) =>
      requests.push(key);
    expect(snapshot({ onSelectionChange })).toMatchObject({
      selectedKey: null,
      canGoBack: false,
      value: { primary: { type: 'hidden' }, secondary: { type: 'expanded' } },
    });
    expect(
      snapshot({ defaultSelectedKey: 0, onSelectionChange }),
    ).toMatchObject({
      selectedKey: 0,
      canGoBack: true,
      value: { primary: { type: 'expanded' }, secondary: { type: 'hidden' } },
    });
    expect(requests).toEqual([]);
  });

  it('uses the parent selection and canonical adaptive information for each server request', () => {
    const requests: Array<string | number | null> = [];
    const options = {
      selectedKey: 'first',
      onSelectionChange: (key: string | number | null) => requests.push(key),
      adaptiveInfo: calculateWindowAdaptiveInfo({ width: 1280, height: 800 }),
    };
    expect(snapshot(options)).toMatchObject({
      selectedKey: 'first',
      value: { primary: { type: 'expanded' }, secondary: { type: 'expanded' } },
    });
    expect(snapshot({ ...options, selectedKey: null })).toMatchObject({
      selectedKey: null,
      canGoBack: false,
    });
    expect(requests).toEqual([]);
  });
});

// Compile-time caller contract; these objects are not passed to a live hook.
const uncontrolled: UseListDetailOptions<string> = {
  defaultSelectedKey: 'first',
};
const controlled: UseListDetailOptions<number> = {
  selectedKey: 0,
  onSelectionChange: () => {},
};
// @ts-expect-error Controlled callers must receive selection requests.
const missingCallback: UseListDetailOptions<string> = { selectedKey: 'first' };
// @ts-expect-error A caller must choose a controlled value or an uncontrolled default.
const mixedOwnership: UseListDetailOptions<string> = {
  selectedKey: 'first',
  defaultSelectedKey: 'second',
  onSelectionChange: () => {},
};
const objectKey: UseListDetailOptions<string> = {
  // @ts-expect-error Keys are stable scalar application identifiers.
  defaultSelectedKey: { id: 'first' },
};
void [uncontrolled, controlled, missingCallback, mixedOwnership, objectKey];

// These hook calls are a compile-time consumer fixture, never rendered.
function ListDetailKeyTypeContract() {
  const text = useListDetail({ defaultSelectedKey: 'first' });
  text.open('second');
  // @ts-expect-error A string default still establishes string keys.
  text.open(1);
  const numeric = useListDetail({ defaultSelectedKey: 0 });
  numeric.open(1);
  // @ts-expect-error A numeric default still establishes number keys.
  numeric.open('second');
  const explicit = useListDetail<'a' | 'b'>({ defaultSelectedKey: 'a' });
  explicit.open('b');
  // @ts-expect-error Explicit key domains remain narrow.
  explicit.open('c');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const controlled = useListDetail({
    selectedKey,
    onSelectionChange: (key) => setSelectedKey(key),
  });
  controlled.open('second');
  // @ts-expect-error Controlled string state establishes string keys.
  controlled.open(1);
  const empty = useListDetail({ defaultSelectedKey: null });
  empty.open('first');
  empty.open(0);
}
void ListDetailKeyTypeContract;
