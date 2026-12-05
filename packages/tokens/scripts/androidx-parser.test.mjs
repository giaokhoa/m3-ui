import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeTokenExpression, parseAndroidXTokenFile } from './androidx/parser.mjs';

test('normalizes supported AndroidX audit expressions', () => {
  assert.equal(normalizeTokenExpression('0.38f'), 0.38);
  assert.equal(normalizeTokenExpression('18.0.dp'), 18);
  assert.deepEqual(normalizeTokenExpression('ColorSchemeKeyTokens.Primary'), { kind: 'color', value: 'primary' });
  assert.deepEqual(normalizeTokenExpression('ElevationTokens.Level3'), { kind: 'elevation', value: 'level3' });
  assert.deepEqual(normalizeTokenExpression('ShapeKeyTokens.CornerFull'), { kind: 'shape', value: 'full' });
  assert.deepEqual(normalizeTokenExpression('TypographyKeyTokens.LabelLarge'), { kind: 'typography', value: 'labelLarge' });
});

test('parses AndroidX token declarations without generating files', () => {
  const parsed = parseAndroidXTokenFile(`
// VERSION: v0_test
internal object DemoTokens {
    const val DisabledOpacity = 0.38f
    inline val ContainerColor: ColorToken
        get() = ColorSchemeKeyTokens.Primary
    inline val ContainerHeight: androidx.compose.ui.unit.Dp
        get() = 40.0.dp
}
`, 'DemoTokens.kt');
  assert.equal(parsed.version, 'v0_test');
  assert.equal(parsed.objectName, 'DemoTokens');
  assert.deepEqual(parsed.tokens, { disabledOpacity: 0.38, containerColor: { kind: 'color', value: 'primary' }, containerHeight: 40 });
});

test('parses explicit Float declarations emitted by the v41.1.19 generator', () => {
  const parsed = parseAndroidXTokenFile(`
// VERSION: 41.1.19
internal object SwitchTokens {
    const val DisabledSelectedHandleOpacity: Float = 1.0f
    const val DisabledSelectedIconOpacity: Float = 0.38f
    inline val TrackHeight: androidx.compose.ui.unit.Dp
        get() = 32.0.dp
}
`, 'SwitchTokens.kt');
  assert.deepEqual(parsed.tokens, { disabledSelectedHandleOpacity: 1, disabledSelectedIconOpacity: 0.38, trackHeight: 32 });
});

test('fails loudly instead of guessing unsupported expressions', () => {
  assert.throws(() => normalizeTokenExpression('someFunction()'), /Unsupported AndroidX token expression/);
});
