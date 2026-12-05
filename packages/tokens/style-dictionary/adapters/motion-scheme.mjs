import { defineCssAdapter, tokenReader } from '../adapter-helpers.mjs';

export function createMotionSchemeCss(context) {
  const get = tokenReader(context, 'Motion scheme CSS');
  const line = (name, value) => `  ${name}: ${String(value)};`;
  const springNames = ['defaultSpatial', 'defaultEffects', 'fastSpatial', 'fastEffects'];
  const cssSpringName = (name) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  // CSS linear() samples generated from immutable Compose spring parameters.
  // No parallel hand-maintained easing tables are introduced.
  const expressiveSpring = (name) => {
    const damping = Number(get(`motion.spring.expressive.${name}.dampingRatio`));
    const stiffness = Number(get(`motion.spring.expressive.${name}.stiffness`));
    const omega = Math.sqrt(stiffness);
    const duration = Math.min(900, Math.ceil(1000 * (damping >= 1 ? 6.64 / omega : 4.61 / (damping * omega))));
    const response = (time) => {
      const theta = omega * time;
      if (damping >= 1) return 1 - Math.exp(-theta) * (1 + theta);
      const wd = Math.sqrt(1 - damping * damping);
      return 1 - Math.exp(-damping * theta) * (Math.cos(wd * theta) + damping / wd * Math.sin(wd * theta));
    };
    const points = Array.from({ length: 21 }, (_, index) =>
      `${index === 20 ? 1 : Number(response(duration / 1000 * index / 20).toFixed(4))} ${index * 5}%`);
    return { duration: `${duration}ms`, easing: `linear(${points.join(', ')})` };
  };
  const standardSpringLines = springNames.flatMap((name) => [
    line(`--m3-spring-${cssSpringName(name)}-duration`, get(`motion.spring.${name}.duration`)),
    line(`--m3-spring-${cssSpringName(name)}-easing`, get(`motion.spring.${name}.easing`)),
  ]);
  const expressiveSpringLines = springNames.flatMap((name) => {
    const spring = expressiveSpring(name);
    return [
      line(`--m3-spring-${cssSpringName(name)}-duration`, spring.duration),
      line(`--m3-spring-${cssSpringName(name)}-easing`, spring.easing),
    ];
  });
  const shapeRoles = ['none', 'extraSmall', 'small', 'medium', 'large', 'largeIncreased', 'extraLarge', 'extraLargeIncreased', 'extraExtraLarge', 'full'];
  const shapeLines = shapeRoles.map((role) => line(`--m3-shape-${cssSpringName(role)}`, get(`shape.${role}`)));

  const springConsumers = {
    '.switch': { 'switch-geometry': 'fastSpatial' },
    '.radio-button': { 'radio-color': 'defaultEffects', 'radio-dot': 'fastSpatial' },
    '.checkbox': { 'checkbox-box-in': 'defaultEffects', 'checkbox-box-out': 'fastEffects', 'checkbox-mark': 'defaultSpatial' },
    '.icon-button': { 'icon-button-shape': 'fastSpatial' },
    '.fab': { 'fab-expand-size': 'fastSpatial', 'fab-expand-opacity': 'fastEffects' },
    '.button-group, .button-group__menu-popover': { 'button-group-motion': 'fastSpatial' },
    '.list-item': { 'list-item-shape': 'fastSpatial' },
    '.bottom-sheet': { 'bottom-sheet-show': 'defaultSpatial', 'bottom-sheet-settle': 'defaultSpatial', 'bottom-sheet-hide': 'fastEffects' },
    '.modal-bottom-sheet': { 'modal-bottom-sheet-scrim': 'defaultEffects' },
    '.tabs': { 'tabs-motion': 'defaultSpatial' },
    '.date-picker': { 'date-picker-spatial': 'defaultSpatial', 'date-picker-effects-in': 'defaultEffects', 'date-picker-effects-out': 'fastEffects' },
    '.time-picker': { 'tp-spatial': 'defaultSpatial', 'tp-effects': 'defaultEffects' },
  };
  const scopedSpringConsumers = Object.entries(springConsumers).flatMap(([selectors, roles]) => [
    `  :scope :is(${selectors}) {`,
    ...Object.entries(roles).flatMap(([property, role]) => [
      line(`--_${property}-duration`, `var(--m3-spring-${cssSpringName(role)}-duration)`),
      line(`--_${property}-easing`, `var(--m3-spring-${cssSpringName(role)}-easing)`),
    ]),
    '  }',
  ]);
  return [
    ':root {', ...shapeLines, '}',
    '[data-m3-theme] {', ...standardSpringLines, '}',
    '[data-m3-theme][data-m3-motion-scheme="expressive"] {', ...expressiveSpringLines, '}',
    // Nearest-theme scoping prevents an outer expressive theme from leaking into
    // a nested Standard theme. The underlying DTCG CSS remains unchanged.
    '@scope ([data-m3-theme][data-m3-motion-scheme="expressive"]) to ([data-m3-theme]) {',
    ...scopedSpringConsumers,
    '}',
  ].join('\n');
}
export default defineCssAdapter('motion-scheme', createMotionSchemeCss);
