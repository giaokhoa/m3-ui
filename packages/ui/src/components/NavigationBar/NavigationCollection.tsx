import {
  Children,
  Fragment,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';
import {
  Button as AriaButton,
  Tab as AriaTab,
  TabList as AriaTabList,
  TabPanel as AriaTabPanel,
  Tabs as AriaTabs,
  type ButtonProps,
  type ButtonRenderProps,
  type Key,
  type TabProps,
  type TabPanelProps,
  type TabRenderProps,
} from 'react-aria-components';

/** Shared selection contract for Material navigation collections. */
export interface NavigationSelectionProps {
  /** Use links for URL destinations; tabs for selecting content in this page. */
  itemSemantics?: 'tabs' | 'links';
  selectedKey?: Key;
  defaultSelectedKey?: Key;
  onSelectionChange?: (key: Key) => void;
  /** Manual activation preserves the existing item onPress selection contract. */
  keyboardActivation?: 'automatic' | 'manual';
  /** Associated NavigationPanel elements, rendered outside the navigation landmark. */
  panels?: ReactNode;
}

const NavigationTabContext = createContext(false);

type LegacyItem = { id?: Key; selected?: boolean; children?: ReactNode };

export function prepareNavigationItems(children: ReactNode) {
  const items: ReactNode[] = [];
  let selectedKey: Key | undefined;
  const visit = (nodes: ReactNode, prefix = '') => {
    Children.forEach(nodes, (node, index) => {
      if (!isValidElement<LegacyItem>(node)) return;
      const key = `${prefix}${node.key ?? index}`;
      if (node.type === Fragment) {
        visit(node.props.children, `${key}/`);
        return;
      }
      const id = node.props.id ?? key;
      if (node.props.selected && selectedKey === undefined) selectedKey = id;
      items.push(cloneElement(node, { id, key }));
    });
  };
  visit(children);
  return { items, selectedKey };
}

/** Adapts legacy selected/onPress children; React Aria owns all tab behavior. */
export function NavigationCollection({
  itemSemantics = 'tabs',
  selectedKey,
  defaultSelectedKey,
  onSelectionChange,
  keyboardActivation = 'manual',
  panels,
  children,
  orientation,
  label,
  className,
  render,
}: NavigationSelectionProps & {
  children: ReactNode;
  orientation: 'horizontal' | 'vertical';
  label: string;
  className?: string;
  render: (items: ReactNode) => ReactNode;
}) {
  if (itemSemantics === 'links') {
    return (
      <NavigationTabContext.Provider value={false}>
        {render(<div className={className}>{children}</div>)}
      </NavigationTabContext.Provider>
    );
  }

  const prepared = prepareNavigationItems(children);
  return (
    <AriaTabs
      selectedKey={selectedKey ?? prepared.selectedKey}
      defaultSelectedKey={defaultSelectedKey}
      onSelectionChange={onSelectionChange}
      orientation={orientation}
      keyboardActivation={keyboardActivation}
      style={{ display: 'contents' }}
    >
      {render(
        <NavigationTabContext.Provider value>
          <AriaTabList aria-label={label} className={className}>
            {prepared.items}
          </AriaTabList>
        </NavigationTabContext.Provider>,
      )}
      {panels}
    </AriaTabs>
  );
}

/** A panel associated with the matching item id in a navigation collection. */
export function NavigationPanel(props: TabPanelProps) {
  return <AriaTabPanel {...props} />;
}

/** Keeps existing button render customizations while delegating tabs to RAC. */
export function NavigationItemHost({
  selected,
  id,
  hideUnselectedLabel,
  render,
  className,
  style,
  children,
  isPending = false,
  type = 'button',
  ...props
}: Omit<ButtonProps, 'id'> & {
  id?: Key;
  selected?: boolean;
  hideUnselectedLabel?: boolean;
}) {
  const isTab = useContext(NavigationTabContext);
  if (!isTab) {
    return (
      <AriaButton
        {...props}
        id={id === undefined ? undefined : String(id)}
        type={type}
        isPending={isPending}
        aria-pressed={selected}
        data-selected={selected || undefined}
        data-label-hidden={(hideUnselectedLabel && !selected) || undefined}
        render={render}
        className={className}
        style={style}
      >
        {children}
      </AriaButton>
    );
  }

  const buttonState = (state: TabRenderProps): ButtonRenderProps => ({
    ...state,
    isPending,
  });
  return (
    // The host stays a button; RAC types its default Tab host as a div.
    <AriaTab
      {...(props as TabProps)}
      id={id}
      isDisabled={props.isDisabled || isPending}
      className={(state) =>
        typeof className === 'function'
          ? className({
              ...buttonState(state),
              defaultClassName: state.defaultClassName,
            })
          : (className ?? '')
      }
      style={(state) =>
        typeof style === 'function'
          ? style({ ...buttonState(state), defaultStyle: state.defaultStyle })
          : style
      }
      render={(domProps, state) => {
        const buttonProps = {
          ...domProps,
          type,
          disabled: state.isDisabled,
          'data-selected': state.isSelected || undefined,
          'data-label-hidden':
            (hideUnselectedLabel && !state.isSelected) || undefined,
        } as ComponentPropsWithRef<'button'> & {
          'data-selected'?: boolean;
          'data-label-hidden'?: boolean;
        };
        return render ? (
          render(buttonProps, buttonState(state))
        ) : (
          <button {...buttonProps} />
        );
      }}
    >
      {(state) =>
        typeof children === 'function'
          ? children({ ...buttonState(state), defaultChildren: null })
          : children
      }
    </AriaTab>
  );
}
