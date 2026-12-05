import {
  cssValue,
  defineCssAdapter,
  tokenReader,
  withOpacity,
} from '../adapter-helpers.mjs';

export function createScrollFieldCss(context) {
  const get = tokenReader(context, 'ScrollField CSS');
  const component = (name) => get(`component.scrollField.${name}`);
  const line = (name, value) => `  ${name}: ${cssValue(value)};`;
  const typography = (prefix, role) => [
    line(`--_sf-${prefix}-font-family`, `var(--font-family-${get(`typography.${role}.fontFamily`)})`),
    line(`--_sf-${prefix}-font-size`, get(`typography.${role}.fontSize`)),
    line(`--_sf-${prefix}-line-height`, get(`typography.${role}.lineHeight`)),
    line(`--_sf-${prefix}-font-weight`, get(`typography.${role}.fontWeight`)),
    line(`--_sf-${prefix}-letter-spacing`, get(`typography.${role}.letterSpacing`)),
  ];

  return [
    '.scroll-field {',
    line('--_sf-container-height', component('containerHeight')),
    line('--scroll-field-row', component('itemPitch')),
    line('--_sf-container-shape', get(`shape.${component('containerShape')}`)),
    line('--scroll-field-container', component('containerColor')),
    line('--scroll-field-content', component('contentColor')),
    line('--scroll-field-selected-content', component('selectedContentColor')),
    line('--scroll-field-disabled-container', withOpacity(component('disabledContainerColor'), component('disabledOpacity'))),
    line('--scroll-field-disabled-content', withOpacity(component('disabledContentColor'), component('disabledOpacity'))),
    line('--scroll-field-disabled-selected-content', withOpacity(component('disabledContentColor'), component('disabledOpacity'))),
    ...typography('item', component('itemTextFont')),
    ...typography('selected-item', component('selectedItemTextFont')),
    line('--_sf-spatial-duration', get('motion.spring.fastSpatial.duration')),
    line('--_sf-spatial-easing', get('motion.spring.fastSpatial.easing')),
    line('--_sf-effects-duration', get('motion.spring.fastEffects.duration')),
    line('--_sf-effects-easing', get('motion.spring.fastEffects.easing')),
    '}',
    '',
  ].join('\n');
}

export default defineCssAdapter('scroll-field', createScrollFieldCss);
