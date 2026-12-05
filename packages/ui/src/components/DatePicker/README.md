# DatePicker implementation notes

Read this file before changing DatePicker token ownership, elevation painting, modal/docked surface behavior, calendar geometry, or display-mode runtime behavior.

## Material elevation semantics

DatePicker has two distinct semantic elevation cases:

- `variant="modal"` is dialog content. The Dialog surface owns the modal shadow, so DatePicker itself selects `level0` and adds no second shadow.
- `variant="docked"` is a standalone surface. Its canonical `component.datePickerDocked.containerElevation` token is `level3`.

`getDatePickerElevationLevel()` currently selects between those cases. Runtime code may choose the semantic level, while immutable Material shadow geometry remains compiler-owned rather than being rebuilt in TypeScript.

The same modal/docked distinction applies to DateRangePicker because it shares the same surface implementation.

## Current web rendering

The current `.date-picker` root owns rounded clipping with `overflow: hidden`. A descendant shadow painter inside that clipped root would not render the outer shadow correctly, so the current implementation paints the generated elevation recipe on the root using `.elevation-host` and `data-elevation`.

That host-paint arrangement is an implementation detail, not the semantic DatePicker contract. A future implementation may use another paint boundary if it preserves modal `level0`, docked `level3`, clipping, calendar geometry, animation, interaction behavior, and Dialog composition.

`@m3-ui/tokens/elevation.css` owns immutable shadow geometry/opacities, shared elevation CSS applies the generated recipe, and `ThemeProvider` owns the concrete `--shadow` role.

## Runtime behavior

Calendar/date state, year-range validation, locale formatting, React Aria focus/selection state, month navigation, year chooser behavior, display-mode transitions, and reduced-motion behavior remain runtime concerns. Elevation work should preserve those observable mechanics rather than freeze the current wrapper/root structure.

The year chooser composes React Aria `CalendarYearPicker` with a `ListBox`/`ListBoxItem` grid. `CalendarYearPicker` owns the available year items and selected key, while the ListBox owns option semantics, focus, keyboard navigation, and selection behavior. Material code supplies only the three-column presentation, Ripple paint, selected styling, scroll-to-current-year behavior, and closing the chooser after an item action; do not hand-author `role="listbox"`/`role="option"` or a parallel year-navigation state machine.

Modal DatePicker remains semantically `level0` even in isolated stories; the standalone story does not change its role as dialog content. Docked DatePicker remains canonical `level3` unless the Material/token source changes.

## State ownership and SSR

The public ISO date-only value is converted to `CalendarDate` and passed directly to React Aria Calendar/RangeCalendar as controlled `value`. The calendar never copies that value through a context-mutating effect. Initial rendering, including SSR, therefore uses the supplied selection and month; mounting or applying new props does not emit selection callbacks.

`displayedMonth` is a month anchor, while React Aria focus is a specific day. The local focus adapter supplies `focusedValue`, retains the current day for movement inside a month, and reports only user navigation to another month through `onDisplayedMonthChange`. If a controlled caller declines that month request, the previously focused day remains active. External month updates are applied without feedback callbacks. React Aria remains responsible for keyboard movement, month/year navigation, selection, and calendar semantics.

## CSS packaging

Source/dev and modular style consumers currently include generated elevation CSS and shared elevation paint CSS before `date-picker.css`. Generated shadow geometry remains centralized under the token build output rather than copied into DatePicker CSS.

## Validation

Tests should cover the actual semantic/rendering result:

- modal DatePicker selects `level0` and computes no DatePicker-owned shadow;
- docked DatePicker selects canonical `level3` and computes a visible generated shadow;
- existing clipping, calendar geometry, date selection, keyboard behavior, locale behavior, motion, and Dialog composition remain correct.

Do not add a source-regex guard for `.elevation-host`, wrapper names, or a particular DOM hierarchy. If the paint implementation changes, update these notes and validate the resulting Material behavior directly.

## Locale and calendar values

Omitted `locale` inherits UIProvider/React Aria. Library labels inherit `messages.datePicker`; explicit title/label props remain caller-owned. Values, displayed-month anchors and year limits are Gregorian ISO dates. Both the React Aria calendar and Intl headline/month use the Gregorian calendar for every locale, including locales with non-Gregorian defaults. Language, digits and week conventions still follow locale. See [UI preferences](../../provider/README.md).
