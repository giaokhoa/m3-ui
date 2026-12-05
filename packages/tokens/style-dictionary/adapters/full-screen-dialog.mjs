import { defineCssAdapter, tokenReader } from '../adapter-helpers.mjs';

function createFullScreenDialogCss(context) {
  const get = tokenReader(context, 'Full screen dialog CSS');
  const base = 'component.fullScreenDialog';
  const role = get(`${base}.headerHeadlineFont`);
  const line = (name, value) => `  ${name}: ${value};`;
  return [
    '.full-screen-dialog {',
    line('--_full-dialog-color', get(`${base}.containerColor`)),
    line('--_full-dialog-header-color', get(`${base}.headerContainerColor`)),
    line('--_full-dialog-header-height', get(`${base}.headerContainerHeight`)),
    line('--_full-dialog-title-color', get(`${base}.headerHeadlineColor`)),
    line('--_full-dialog-title-family', `var(--font-family-${get(`typography.${role}.fontFamily`)})`),
    line('--_full-dialog-title-size', get(`typography.${role}.fontSize`)),
    line('--_full-dialog-title-line-height', get(`typography.${role}.lineHeight`)),
    line('--_full-dialog-title-weight', get(`typography.${role}.fontWeight`)),
    '}', '',
  ].join('\n');
}
export default defineCssAdapter('full-screen-dialog', createFullScreenDialogCss);
