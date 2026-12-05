# Time picker parity and accessibility

## Reviewed source and ownership

The reviewed AndroidX implementation is [TimePicker.kt at b31421bc](https://github.com/androidx/androidx/blob/b31421bc22fc24b2f987f9858e397c2d426ee1b8/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/TimePicker.kt). Canonical component tokens and their Style Dictionary adapter own immutable geometry, typography, role colors, and motion. The React renderer owns controlled state, browser geometry, and native interaction lifecycles.

Hour/minute display selection uses the installed React Aria `RadioGroup` and `Radio` components. This maps Compose's mutually exclusive selector group to native web radio semantics. The period selector is a separate radio group. React Aria owns radio inputs, checked/disabled state, one tab stop per group, arrow navigation, and press/focus behavior; shared Ripple consumes its interaction state.

The numeric group has a localized `messages.timePicker.selectField` label (default “Hour or minute”). Each option includes its localized field name and displayed value. The colon is decorative. TimePicker selectors inherit the effective component direction, including nested provider and instance locales. This preserves the existing web direction contract. TimeScroll alone keeps its numeric columns in left-to-right reading order while surrounding controls follow locale direction. The dial's existing keyboard/value semantics are unchanged.

## Scroll variants

| Composition | Field height | Item center pitch |
| --- | ---: | ---: |
| Default contained `TimeScroll` | 120px | 52px |
| `TimeScroll` with a `toggle` | 136px | 60px |

The distinction follows `TimeScrollImpl` in the reviewed source. A toggle creates the uncontained side-control composition; it does not change the default contained variant. Both use `ScrollField` with fixed slots and its canonical selected/unselected typography. The 136px frame and 60px pitch preserve partially visible neighbors.

`toggle?: ReactNode` is a narrow composition slot for the application's mode action. The caller supplies its accessible name and callback and owns which mode to show next:

```tsx
<TimeScroll
  value={value}
  onChange={setValue}
  toggle={
    <TextButton aria-label="Use text input" onPress={() => setMode('input')}>
      Input
    </TextButton>
  }
/>
```

The side column provides a 140px frame, 48px interaction slots, and 40px period visuals. It includes AM/PM in 12-hour mode and only the supplied toggle in 24-hour mode. Keep the supplied control compact enough for its slot. Disabled time fields and AM/PM values remain available to assistive technology; the supplied mode action is inert while the picker is disabled. There is no parallel mode state or hidden TimeInput instance inside TimeScroll.

`TimeInput` retains its existing API and raw-draft behavior. This synchronization does not add a toggle prop to TimeInput.

## Localized period labels

The period label follows the overflow fixes in AndroidX [50498fe6](https://github.com/androidx/androidx/commit/50498fe64b1ce5bbbe99c3296039fd90d0954606) and [49096aeb](https://github.com/androidx/androidx/commit/49096aeb09f8b51a592c6e42c9e28ac63056ed92). Labels stay on one line with 4px horizontal padding. The requested typography is retained when it fits. Only overflowing labels reduce their font size, with the canonical 6px lower bound; the generated relative line height follows the resulting text size.

The private renderer measures the available content frame and the rendered text. It responds to locale, font and element-size changes, and restores the requested font when space becomes sufficient. It keeps the complete localized AM/PM string and the existing React Aria radio name, state and target dimensions. Page zoom scales the target and text together; the browser tests additionally enlarge only text to exercise actual overflow.

The same fitting behavior is a web adaptation for the uncontained TimeScroll's fixed 40px period visual. Compose's side control uses a minimum width and single-line label, whereas this web composition has a bounded visual frame. No public font-fitting API or alternate period abbreviations are introduced.

## Public behavior verification

Browser contracts cover group names, checked state, roving keyboard focus, controlled selection and external updates, disabled behavior, shared Ripple, standard/vibrant layouts, localized Arabic labels, RTL order, and provider reduced motion. Scroll consumers also verify fixed pitch, partial clipping, wheel/drag/keyboard selection, 24-hour behavior, and passing the same controlled time to the supplied mode action. Label tests measure actual text ranges in standard/vibrant, vertical/horizontal, input, contained scroll and uncontained scroll compositions. They cover text-only enlargement, Nepali/Lao/Assamese day periods, Hebrew RTL, disabled radios and typography restoration. Existing hydration direction tests cover nested providers and explicit instance locales.

See the [research and verification record](../../../../../docs/research/material-2026-12-05/scroll-field.md) for the upstream distinction and failures reproduced before implementation.
