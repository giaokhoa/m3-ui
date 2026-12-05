import { describe, expect, it, vi } from 'vitest';
import {
  SheetState,
  SheetValue,
  calculateSheetAnchors,
  dampenSheetVelocity,
  resolveSheetTarget,
} from './SheetState';

describe('BottomSheet SheetState', () => {
  it('keeps a short sheet partially expanded at half its content height', () => {
    const state = new SheetState();
    const anchors = calculateSheetAnchors({
      viewportHeight: 800,
      sheetHeight: 200,
    });

    state.show();
    state.reconcileAnchors(anchors);

    expect(anchors).toEqual({
      [SheetValue.Hidden]: 800,
      [SheetValue.PartiallyExpanded]: 700,
      [SheetValue.Expanded]: 600,
    });
    expect(state.currentValue).toBe(SheetValue.PartiallyExpanded);
    expect(state.targetValue).toBe(SheetValue.PartiallyExpanded);
  });

  it('calculates AndroidX deterministic anchors for tall and short sheets', () => {
    expect(
      calculateSheetAnchors({
        viewportHeight: 800,
        sheetHeight: 600,
      }),
    ).toEqual({
      [SheetValue.Hidden]: 800,
      [SheetValue.PartiallyExpanded]: 500,
      [SheetValue.Expanded]: 200,
    });

    expect(
      calculateSheetAnchors({
        viewportHeight: 800,
        sheetHeight: 300,
      }),
    ).toEqual({
      [SheetValue.Hidden]: 800,
      [SheetValue.PartiallyExpanded]: 650,
      [SheetValue.Expanded]: 500,
    });
  });

  it('caps the default partial visibility at half the viewport for oversized content', () => {
    expect(
      calculateSheetAnchors({ viewportHeight: 800, sheetHeight: 1200 }),
    ).toEqual({
      [SheetValue.Hidden]: 800,
      [SheetValue.PartiallyExpanded]: 400,
      [SheetValue.Expanded]: 0,
    });
  });

  it('does not expose a partial anchor for zero-height content', () => {
    expect(
      calculateSheetAnchors({ viewportHeight: 800, sheetHeight: 0 }),
    ).toEqual({ [SheetValue.Hidden]: 800 });
    expect(
      calculateSheetAnchors({
        viewportHeight: 800,
        sheetHeight: 0,
        enabledValues: [SheetValue.PartiallyExpanded, SheetValue.Expanded],
        partialExpandedHeight: 56,
      }),
    ).toEqual({});
  });

  it('reconciles a removed partial anchor through the confirmation callback', () => {
    const confirmValueChange = vi.fn(() => true);
    const state = new SheetState({
      initialValue: SheetValue.PartiallyExpanded,
      confirmValueChange,
    });

    expect(state.reconcileAnchors({ [SheetValue.Hidden]: 800 })).toBe(true);
    expect(state.currentValue).toBe(SheetValue.Hidden);
    expect(confirmValueChange).toHaveBeenCalledExactlyOnceWith(SheetValue.Hidden);
  });

  it('preserves a caller veto when content no longer has a visible anchor', () => {
    const confirmValueChange = vi.fn(() => false);
    const state = new SheetState({
      initialValue: SheetValue.PartiallyExpanded,
      confirmValueChange,
    });

    expect(state.reconcileAnchors({ [SheetValue.Hidden]: 800 })).toBe(false);
    expect(state.currentValue).toBe(SheetValue.PartiallyExpanded);
    expect(confirmValueChange).toHaveBeenCalledExactlyOnceWith(SheetValue.Hidden);
  });

  it('falls back to Expanded when the partial anchor is removed', () => {
    const state = new SheetState({ initialValue: SheetValue.PartiallyExpanded });
    const anchors = calculateSheetAnchors({
      viewportHeight: 800,
      sheetHeight: 200,
      enabledValues: [SheetValue.Hidden, SheetValue.Expanded],
    });

    expect(anchors).toEqual({ [SheetValue.Hidden]: 800, [SheetValue.Expanded]: 600 });
    expect(state.reconcileAnchors(anchors)).toBe(true);
    expect(state.currentValue).toBe(SheetValue.Expanded);
  });

  it('preserves the requested state until a persistent empty sheet has an anchor', () => {
    const state = new SheetState({
      enabledValues: [SheetValue.PartiallyExpanded, SheetValue.Expanded],
      initialValue: SheetValue.PartiallyExpanded,
    });

    expect(state.reconcileAnchors({})).toBe(false);
    expect(state.currentValue).toBe(SheetValue.PartiallyExpanded);
  });

  it('accepts an explicit partially-expanded visible height for scaffold peek anchors', () => {
    expect(
      calculateSheetAnchors({
        viewportHeight: 800,
        sheetHeight: 600,
        partialExpandedHeight: 56,
      }),
    ).toEqual({
      [SheetValue.Hidden]: 800,
      [SheetValue.PartiallyExpanded]: 744,
      [SheetValue.Expanded]: 200,
    });
  });

  it('uses the 56px positional threshold and advances one enabled anchor', () => {
    const anchors = calculateSheetAnchors({
      viewportHeight: 800,
      sheetHeight: 600,
    });

    expect(
      resolveSheetTarget({
        currentValue: SheetValue.Expanded,
        offset: 250,
        velocity: 0,
        anchors,
      }),
    ).toBe(SheetValue.Expanded);

    expect(
      resolveSheetTarget({
        currentValue: SheetValue.Expanded,
        offset: 270,
        velocity: 0,
        anchors,
      }),
    ).toBe(SheetValue.PartiallyExpanded);

    expect(
      resolveSheetTarget({
        currentValue: SheetValue.PartiallyExpanded,
        offset: 570,
        velocity: 0,
        anchors,
      }),
    ).toBe(SheetValue.Hidden);
  });

  it('uses velocity direction above 125px/s even before the positional threshold', () => {
    const anchors = calculateSheetAnchors({
      viewportHeight: 800,
      sheetHeight: 600,
    });

    expect(
      resolveSheetTarget({
        currentValue: SheetValue.PartiallyExpanded,
        offset: 520,
        velocity: -180,
        anchors,
      }),
    ).toBe(SheetValue.Expanded);

    expect(
      resolveSheetTarget({
        currentValue: SheetValue.PartiallyExpanded,
        offset: 490,
        velocity: 180,
        anchors,
      }),
    ).toBe(SheetValue.Hidden);
  });

  it('preserves the selected state when an explicit peek reaches the full sheet height', () => {
    const anchors = calculateSheetAnchors({
      viewportHeight: 800,
      sheetHeight: 300,
      partialExpandedHeight: 300,
    });
    const state = new SheetState({
      initialValue: SheetValue.PartiallyExpanded,
    });

    expect(state.reconcileAnchors(anchors)).toBe(false);
    expect(state.currentValue).toBe(SheetValue.PartiallyExpanded);
    expect(
      resolveSheetTarget({
        currentValue: SheetValue.PartiallyExpanded,
        offset: 500,
        velocity: 0,
        anchors,
      }),
    ).toBe(SheetValue.PartiallyExpanded);
    expect(
      resolveSheetTarget({
        currentValue: SheetValue.Expanded,
        offset: 500,
        velocity: 0,
        anchors,
      }),
    ).toBe(SheetValue.Expanded);
    expect(
      resolveSheetTarget({
        currentValue: SheetValue.PartiallyExpanded,
        offset: 580,
        velocity: 0,
        anchors,
      }),
    ).toBe(SheetValue.Hidden);
  });

  it('ports near-hidden velocity dampening without dropping a valid fling below threshold', () => {
    const anchors = calculateSheetAnchors({
      viewportHeight: 800,
      sheetHeight: 600,
    });

    expect(dampenSheetVelocity(500, 750, anchors)).toBe(125);
    expect(dampenSheetVelocity(100, 750, anchors)).toBeCloseTo(16);
    expect(dampenSheetVelocity(-500, 750, anchors)).toBe(-500);
  });

  it('exposes Compose-like imperative transitions and respects confirmValueChange', () => {
    const confirmValueChange = vi.fn(
      (value: string) => value !== SheetValue.Hidden,
    );
    const state = new SheetState({ confirmValueChange });

    expect(state.show()).toBe(true);
    expect(state.currentValue).toBe(SheetValue.PartiallyExpanded);
    expect(state.expand()).toBe(true);
    expect(state.currentValue).toBe(SheetValue.Expanded);
    expect(state.partialExpand()).toBe(true);
    expect(state.currentValue).toBe(SheetValue.PartiallyExpanded);
    expect(state.hide()).toBe(false);
    expect(state.isVisible).toBe(true);
    expect(confirmValueChange).toHaveBeenLastCalledWith(SheetValue.Hidden);
  });

  it('requires Expanded and rejects commands for disabled states', () => {
    expect(
      () =>
        new SheetState({
          enabledValues: [SheetValue.Hidden],
          initialValue: SheetValue.Hidden,
        }),
    ).toThrow('Expanded must be one of the enabled sheet values.');

    const expandedOnly = new SheetState({
      enabledValues: [SheetValue.Expanded],
      initialValue: SheetValue.Expanded,
    });
    expect(() => expandedOnly.partialExpand()).toThrow(
      'PartiallyExpanded is disabled',
    );
    expect(() => expandedOnly.hide()).toThrow(
      'Hidden is not an enabled sheet value',
    );
  });
});
