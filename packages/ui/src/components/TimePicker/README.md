# Time picker parity and accessibility

## Reviewed source and ownership

The reviewed AndroidX implementation is [TimePicker.kt at b31421bc](https://github.com/androidx/androidx/blob/b31421bc22fc24b2f987f9858e397c2d426ee1b8/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3/TimePicker.kt). Canonical component tokens and their Style Dictionary adapter own immutable geometry, typography, role colors, and motion. The React renderer owns controlled state, browser geometry, and native interaction lifecycles.

Hour/minute display selection uses the installed React Aria `RadioGroup` and `Radio` components. This maps Compose's mutually exclusive selector group to native web radio semantics. The period selector is a separate radio group. React Aria owns radio inputs, checked/disabled state, one tab stop per group, arrow navigation, and press/focus behavior; shared Ripple consumes its interaction state.

The numeric group has a localized `messages.timePicker.selectField` label (default “Hour or minute”). Each option includes its localized field name and displayed value. The colon is decorative. Numeric fields stay in left-to-right time order inside an RTL layout, while the surrounding controls follow locale direction. The dial's existing keyboard/value semantics are unchanged.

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

## Public behavior verification

Browser contracts cover group names, checked state, roving keyboard focus, controlled selection and external updates, disabled behavior, shared Ripple, standard/vibrant layouts, localized Arabic labels, RTL order, and provider reduced motion. Scroll consumers also verify fixed pitch, partial clipping, wheel/drag/keyboard selection, 24-hour behavior, and passing the same controlled time to the supplied mode action.

See the [research and verification record](../../../../../docs/research/material-2026-12-05/scroll-field.md) for the upstream distinction and failures reproduced before implementation.
