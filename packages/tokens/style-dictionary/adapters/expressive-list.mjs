import { cssValue, defineCssAdapter, tokenReader } from '../adapter-helpers.mjs';
function createExpressiveListCss(context) {
  const get = tokenReader(context, 'Expressive list CSS');
  const line = (name, value) => `  ${name}: ${cssValue(value)};`;
  return [
    '.expressive-list-expanded {',
    line('--_expanded-shape', get(`shape.${get('component.list.expanded.containerShape')}`)),
    line('--_expanded-container-color', get('component.list.expanded.expandedItemContainerColor')),
    '}',
    '.expressive-list-reveal {',
    line('--_reveal-shape', get(`shape.${get('component.list.reveal.itemContainerShape')}`)),
    line('--_reveal-container-color', get('component.list.reveal.itemContainerColor')),
    line('--_reveal-action-color', get('component.list.reveal.itemActionIconButtonContainerColor')),
    '}',
    '.expressive-reorder-list {',
    line('--_reorder-shape', get(`shape.${get('component.list.reorder.itemShape')}`)),
    line('--_reorder-container-color', get('component.list.reorder.itemContainerColor')),
    line('--_reorder-drop-zone-color', get('component.list.reorder.itemDropZoneColor')),
    '}', '',
  ].join('\n');
}
export default defineCssAdapter('expressive-list', createExpressiveListCss);
