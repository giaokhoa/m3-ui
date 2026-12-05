// Generated from scripts/public-exports.mjs. Edit the named allowlist, then run exports:generate.
// advanced interface; server-callable utilities.
export {
  darkColorScheme,
  getBaselineColorScheme,
  lightColorScheme,
} from './theme/baseline';
export {
  colorRoleToCssVariable,
  schemeToCssVariables,
} from './theme/cssVariables';
export {
  createDynamicColorScheme,
  dynamicSchemeToColorScheme,
} from './theme/dynamic';
export type {
  ColorCssVariable,
  ColorRole,
  ColorScheme,
  DynamicSchemeVariant,
  MotionScheme,
  ThemeMode,
  ThemeShapes,
  ThemeTypography,
} from './theme/types';
export {
  getMaterialTypeCssProperties,
  getMaterialTypeStyle,
} from './theme/typography/typeScale';
export type {
  MaterialTypeEmphasis,
  MaterialTypeRole,
  MaterialTypeStyle,
} from './theme/typography/typeScale';
