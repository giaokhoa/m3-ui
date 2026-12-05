import { cssValue, defineCssAdapter, tokenReader, themeShape } from '../adapter-helpers.mjs';
function createExpressiveListCss(context) {
  const get = tokenReader(context, 'Expressive list CSS');
  const line = (name, value) => `  ${name}: ${cssValue(value)};`;
  return [
    '.expressive-list-expanded {',
    line('--_expanded-shape', themeShape(get, get('component.list.expanded.containerShape'))),
    line('--_expanded-container-color', get('component.list.expanded.expandedItemContainerColor')),
    '}',
    '.expressive-list-reveal {',
    line('--_reveal-shape', themeShape(get, get('component.list.reveal.itemContainerShape'))),
    line('--_reveal-container-color', get('component.list.reveal.itemContainerColor')),
    line('--_reveal-action-color', get('component.list.reveal.itemActionIconButtonContainerColor')),
    '}',
    '.expressive-reorder-list {',
    line('--_reorder-shape', themeShape(get, get('component.list.reorder.itemShape'))),
    line('--_reorder-container-color', get('component.list.reorder.itemContainerColor')),
    line('--_reorder-drop-zone-color', get('component.list.reorder.itemDropZoneColor')),
    '}', '',
  ].join('\n');
}
export default defineCssAdapter('expressive-list', createExpressiveListCss);
