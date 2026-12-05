# ScrollField and TimePicker synchronization

Parent: #479. Implementation: #482. Baseline: `279a9c6930de5b9cd52365d4a417a556ee207a0e`.

## Reviewed requirements

AndroidX [a7db202](https://github.com/androidx/androidx/commit/a7db202ce7d64e5a4c39624e4f82f150cc3ac66b), released in Material3 1.6.0-alpha01, changes the default ScrollField height to 120dp and separates its 52dp item pitch from container height. The default text gap is 16dp. Uncontained TimePicker uses a 60dp pitch within a 136dp frame.

Current web behavior uses height200 and height/3 for both CSS placement and pointer/wheel selection. Changing only height would produce incorrect selection geometry.

## Ownership

Canonical DTCG owns immutable dimensions and semantic role defaults. Style Dictionary emits the concrete component CSS consumed by the existing renderer. React only measures the actual item pitch for live pointer/wheel arithmetic and maintains selection/lifecycle. Upstream Kotlin is evidence, never a build input.

The existing public controlled/uncontrolled index API and spinbutton accessibility contract remain the public test seam. The visible rows stay hidden from accessibility so animation does not announce every frame. Review the TimePicker hour/minute selection group separately against native web and React Aria semantics.

## Verification plan

- Verify default120 and custom-height geometry with independent52px pitch expectations.
- Verify TimePicker scroll consumers use136px height and60px pitch.
- Exercise wheel, drag, keyboard, click, controlled rejection, cancellation, disabled behavior and custom item content.
- Check locale/RTL and reduced motion; inspect selector group labels and selection semantics.
- Keep input behavior and hit targets aligned to the measured item pitch.
- Run focused tests/typechecks, review intentional visual changes, then participate in the integrated full CI and independent Standards/Spec review.

## Implementation status

Research and accepted public test seams recorded. Implementation and verification evidence will be appended in subsequent commits.
