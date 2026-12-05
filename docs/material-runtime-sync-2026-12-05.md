# Material runtime review — December 2026

Parent: #479. Implementation: #484.

This review closes the runtime candidates identified by the December Material audit. Observable behavior is checked against the current primary sources and public web interfaces. Source movement by itself does not require copying Kotlin APIs or replacing React Aria interaction ownership.

## Reviewed sources

- AndroidX Compose Material3: `b31421bc22fc24b2f987f9858e397c2d426ee1b8`.
- Material Web runtime/labs: `7513f667486a2d37e089779d10ada87f6516e1ec`.
- Material Design published content: version `2026-12-01_23-50-07`, recorded by #483.

## Scope and completion evidence

The implementation will record each candidate's source, observable requirement, current behavior, disposition and regression coverage here:

| Candidate | Required evidence |
| --- | --- |
| Slider track icon | Current labs contract, supported sizes/orientation/range, semantics and RTL; a narrow public capability only if justified |
| Slider snapping, overlap and scroll | Public pointer/keyboard probes with React Aria retaining selection ownership |
| Tooltip caret at viewport corners | Rendered placement/caret containment using the existing RAC overlay |
| Wavy progress NaN and mode transitions | Explicit web indeterminate contract, finite SVG geometry and appropriate accessibility state |
| Shape full/none | Existing canonical capability and observable output, separate from native theme APIs |
| Adaptive changes | Native Saver/internalization dispositions without unrelated layout redesign |
| TextField and ButtonGroup | Confirm current props and adjacent-item contraction already express the audited behavior |

Switch and ScrollField/TimePicker are owned by #481 and #482. Token source repinning is owned by #480. Final integrated CI and independent Standards/Spec review are required before this initiative is ready.
