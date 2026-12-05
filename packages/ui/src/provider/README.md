# UI preferences

`UIProvider` owns the application locale, library-owned messages and browser motion preference. It has no dependency on Material color computation. `ThemeProvider` continues to own colors, font setup and overlay containers.

```tsx
import { UIProvider, ThemeProvider, DatePicker, type UIMessageOverrides } from '@m3-ui/ui';

const messages: UIMessageOverrides = {
  datePicker: { selectDate: 'Chọn ngày', nextMonth: 'Tháng sau', previousMonth: 'Tháng trước' },
  timePicker: { hour: 'Giờ', minute: 'Phút', period: 'Buổi' },
  navigation: { primary: 'Điều hướng chính' },
  common: { moreActions: 'Thêm thao tác' },
};

<UIProvider locale="vi-VN" messages={messages} motion="auto">
  <ThemeProvider>
    <DatePicker value="2026-08-26" onChange={setDate} />
  </ThemeProvider>
</UIProvider>
```

## Locale and message inheritance

Omitted `locale`, `messages` and `motion` inherit from the nearest provider. A locale also inherits an enclosing React Aria `I18nProvider`. The locale controls number/date formatting and React Aria's own localized interaction messages; English remains the fallback for library-owned strings unless the application supplies `messages`. Dictionaries do not automatically switch when `locale` changes. Supply the matching dictionary with the request/application locale. Partial message groups merge with the parent, and omitted or `undefined` entries retain their parent fallback. The API does not translate application children, item labels, dialog titles or button text.

The typed groups cover date/time pickers, navigation, overflow menus and app bars, search dialog labels, password visibility controls, bottom sheets, and adaptive pane/resize labels. Formatter functions in `paneExpansion` and `paneResize` keep sentence order and units under the application's control. Existing instance props (`title`, `aria-label`, `overflowLabel`, `secondaryTriggerLabel`, pane label/formatter props) take precedence. Date and time components also accept an explicit `locale` for formatting within that component.

`useUI()` reads the resolved `locale`, read-only `direction`, messages and requested motion policy. `UIProvider` deliberately has no `dir` prop: React Aria's public I18nProvider derives keyboard direction from the locale. Use an RTL locale such as `ar-EG` or `he-IL` to keep DOM writing direction and collection keyboard behavior aligned. Native component `dir` props retain their existing local capability; they do not redefine React Aria's locale. Nested locales establish their own DOM direction.

For SSR, supply the same explicit request locale and messages on the server and client. Without an explicit locale, React Aria supplies its default locale and may resolve the browser locale after hydration. The provider never reads `navigator.language` during a server render.

## Date and time contract

DatePicker and DateRangePicker retain **Gregorian, time-zone-free ISO `YYYY-MM-DD` values**, Gregorian `displayedMonth` anchors and Gregorian year limits. The locale controls language, digits and week conventions. The picker applies `calendar: 'gregory'` to both its React Aria calendar locale and `Intl` headline/month formatting, including when a locale normally uses another calendar or explicitly requests `u-ca-buddhist`. There is no implicit conversion of the public value API to a different calendar. Calendar-system selection requires a separate future API design.

Time values retain numeric `{ hour, minute }` and the explicit `is24Hour` contract. Dial/scroll digits, period names and accessible unit descriptions use `Intl`; TimeInput keeps ASCII raw draft digits for its native numeric input/validation contract. Library-owned field labels come from `messages.timePicker`.

## Motion policy

| Policy | Result |
| --- | --- |
| `auto` (root default) | Observes live `prefers-reduced-motion` changes. |
| `reduced` | Removes nonessential CSS motion and shared ripple/elevation interpolation; renders final feedback and valid static loading/progress visuals. |
| `full` | Preserves the generated Material timing and interpolation even when the OS requests reduced motion. This is an explicit application/parity override. |

CSS variables inherit through ordinary content; nested providers reset or reduce only their own scope. System media fallback also covers standalone component styles without a provider. The styles apply only to library timing declarations, never a blanket `* { animation: none }` reset on application content. Immutable token values do not change.

The shared motion hook resolves the same policy for frame clocks, smooth scrolling, modal completion fallbacks and shared effects. Reduced motion preserves final geometry, selected state, keyboard focus and visible press feedback. `ThreePaneScaffold` paints its target frame and supplies a zero-duration timeline to the standard transition driver; predictive-back decorative scale is disabled. Custom application animation drivers remain responsible for their own lifecycle and must honor the duration requested by the public transition source. Imperative pane-expansion/resize controllers keep their own explicit animation options.

The server and first hydration render use a deterministic reduced snapshot for `auto`; the browser preference is observed after hydration. Explicit `full` and `reduced` are deterministic on both sides.

## Portals and provider order

Place `UIProvider` outside the `ThemeProvider` that owns an overlay host. That theme scope mirrors resolved `lang`, `dir` and motion variables to its owned body portal, while locale/messages also travel through React context. A nested locale/motion scope that opens portals should wrap its own ThemeProvider. Without UIProvider, ThemeProvider preserves native document/wrapper `lang` and `dir` inheritance and does not infer a locale from those attributes. External caller-owned portal containers retain their existing contract: the application must apply matching theme and UI scope attributes/styles to that container.

## Platform references

- [React Aria I18nProvider](https://react-aria.adobe.com/I18nProvider) owns locale and interaction translations.
- [React useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore) requires the same server snapshot during hydration.
- [W3C Understanding Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) explains support for disabling nonessential interaction motion.
