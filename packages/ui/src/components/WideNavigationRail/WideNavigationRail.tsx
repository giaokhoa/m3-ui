import { useUI } from '../../provider/UIContext';
import clsx from 'clsx';
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react';
import {
  Link as AriaLink,
  type LinkProps as AriaLinkProps,
  type ButtonProps as AriaButtonProps,
} from 'react-aria-components';
import {
  NavigationCollection,
  NavigationItemHost,
  type NavigationSelectionProps,
} from '../NavigationBar/NavigationCollection';
import { Ripple, useRipple } from '../../internal/ripple';
import {
  getWideNavigationRailItemStyle,
  getWideNavigationRailStyle,
  wideNavigationRailRuntime,
  wideNavigationRailTokens,
  type WideNavigationRailItemStyleOptions,
  type WideNavigationRailStyleOptions,
} from './WideNavigationRail.defaults';
import {
  WideNavigationRailState,
  WideNavigationRailValue,
  useWideNavigationRailState,
} from './WideNavigationRailState';
import './wide-navigation-rail.css';

export type WideNavigationRailArrangement = 'top' | 'center' | 'bottom';
export type WideNavigationRailIconPosition = 'top' | 'start';

export interface WideNavigationRailProps
  extends
    Omit<HTMLAttributes<HTMLElement>, 'color'>,
    WideNavigationRailStyleOptions,
    NavigationSelectionProps {
  state?: WideNavigationRailState;
  header?: ReactNode;
  arrangement?: WideNavigationRailArrangement;
}

export interface WideNavigationRailItemProps
  extends
    Omit<AriaButtonProps, 'children' | 'id'>,
    WideNavigationRailItemStyleOptions {
  /** Collection key; pair with the same NavigationPanel id in tab mode. */
  id?: string | number;
  selected?: boolean;
  icon: ReactNode;
  label?: ReactNode;
  railExpanded?: boolean;
  iconPosition?: WideNavigationRailIconPosition;
}

const WideNavigationRailExpandedContext = createContext(false);

function dimensionNumber(value: string | number): number {
  const numeric = typeof value === 'number' ? value : Number.parseFloat(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

export function WideNavigationRail({
  state,
  header,
  arrangement = 'top',
  containerColor,
  contentColor,
  itemSemantics,
  selectedKey,
  defaultSelectedKey,
  onSelectionChange,
  keyboardActivation,
  panels,
  className,
  style,
  children,
  'aria-label': ariaLabelProp,
  ...props
}: WideNavigationRailProps) {
  const { messages } = useUI();
  const ariaLabel = ariaLabelProp ?? messages.navigation.primary;

  const fallbackState = useWideNavigationRailState();
  const railState = state ?? fallbackState;
  useSyncExternalStore(
    railState.subscribe,
    railState.getSnapshot,
    railState.getSnapshot,
  );
  const expanded = railState.targetValue === WideNavigationRailValue.Expanded;
  const railRef = useRef<HTMLElement>(null);
  const expandedMinWidth = dimensionNumber(
    wideNavigationRailTokens.expandedContainerWidthMinimum,
  );
  const expandedMaxWidth = dimensionNumber(
    wideNavigationRailTokens.expandedContainerWidthMaximum,
  );
  const [expandedWidth, setExpandedWidth] = useState(expandedMinWidth);

  useLayoutEffect(() => {
    if (!expanded) return;
    const rail = railRef.current;
    if (!rail) return;

    const measureContent = () => {
      let nextWidth = expandedMinWidth;
      const headerElement = rail.querySelector<HTMLElement>(
        '.wide-navigation-rail__header',
      );
      if (headerElement) {
        nextWidth = Math.max(nextWidth, headerElement.scrollWidth);
      }
      rail
        .querySelectorAll<HTMLElement>('.wide-navigation-rail-item__layout')
        .forEach((layout) => {
          nextWidth = Math.max(
            nextWidth,
            layout.scrollWidth +
              wideNavigationRailRuntime.itemHorizontalPadding,
          );
        });

      setExpandedWidth(
        Math.min(
          expandedMaxWidth,
          Math.max(expandedMinWidth, Math.ceil(nextWidth)),
        ),
      );
    };
    measureContent();
    // React Aria materializes collection children after the initial layout pass.
    // Measure their actual content when it arrives or changes, without changing
    // the Material width envelope or depending on collection internals.
    const observer = new MutationObserver(measureContent);
    observer.observe(rail, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [children, expanded, expandedMaxWidth, expandedMinWidth, header]);

  const navigationStyle = {
    ...getWideNavigationRailStyle({ containerColor, contentColor }),
    '--_wide-navigation-rail-expanded-width': `${expandedWidth}px`,
    ...style,
  } as CSSProperties;

  return (
    <NavigationCollection
      itemSemantics={itemSemantics}
      selectedKey={selectedKey}
      defaultSelectedKey={defaultSelectedKey}
      onSelectionChange={onSelectionChange}
      keyboardActivation={keyboardActivation}
      panels={panels}
      orientation="vertical"
      label={ariaLabel}
      className="wide-navigation-rail__items"
      render={(items) => (
        <nav
          {...props}
          ref={railRef}
          aria-label={ariaLabel}
          className={clsx('wide-navigation-rail', className)}
          data-expanded={expanded || undefined}
          data-state={railState.targetValue}
          style={navigationStyle}
        >
          <div
            className="wide-navigation-rail__content"
            data-arrangement={arrangement}
          >
            {header !== undefined ? (
              <div className="wide-navigation-rail__header">{header}</div>
            ) : null}
            <WideNavigationRailExpandedContext.Provider value={expanded}>
              {items}
            </WideNavigationRailExpandedContext.Provider>
          </div>
        </nav>
      )}
    >
      {children}
    </NavigationCollection>
  );
}

export function WideNavigationRailItem({
  selected = false,
  icon,
  label,
  railExpanded,
  iconPosition,
  selectedIconColor,
  selectedTopLabelColor,
  selectedStartLabelColor,
  indicatorColor,
  unselectedIconColor,
  unselectedLabelColor,
  className,
  style,
  render,
  onPressStart,
  onPressEnd,
  isDisabled,
  ...props
}: WideNavigationRailItemProps) {
  const contextExpanded = useContext(WideNavigationRailExpandedContext);
  const expanded = railExpanded ?? contextExpanded;
  const effectiveIconPosition =
    iconPosition ?? (expanded ? ('start' as const) : ('top' as const));
  const horizontal = effectiveIconPosition === 'start';
  const hasLabel = label !== undefined;
  const ripple = useRipple({ origin: 'center' });
  const ripplePressProps = ripple.getPressProps({ onPressStart, onPressEnd });

  return (
    <NavigationItemHost
      {...props}
      {...ripplePressProps}
      isDisabled={isDisabled}
      data-expanded={horizontal || undefined}
      data-has-label={hasLabel || undefined}
      data-icon-position={effectiveIconPosition}
      selected={selected}
      render={render}
      className={(renderProps) => {
        const userClassName =
          typeof className === 'function' ? className(renderProps) : className;
        return userClassName
          ? `wide-navigation-rail-item ${userClassName}`
          : 'wide-navigation-rail-item';
      }}
      style={(renderProps) => {
        const userStyle =
          typeof style === 'function' ? style(renderProps) : style;
        return {
          ...getWideNavigationRailItemStyle(
            selected,
            horizontal,
            hasLabel,
            {
              isHovered: renderProps.isHovered,
              isPressed: renderProps.isPressed,
              isFocusVisible: renderProps.isFocusVisible,
              isDisabled: renderProps.isDisabled,
            },
            {
              selectedIconColor,
              selectedTopLabelColor,
              selectedStartLabelColor,
              indicatorColor,
              unselectedIconColor,
              unselectedLabelColor,
            },
          ),
          ...userStyle,
        };
      }}
    >
      {(renderProps) => (
        <span className="wide-navigation-rail-item__layout">
          <span className="wide-navigation-rail-item__indicator-ripple">
            <span className="wide-navigation-rail-item__indicator" />
            <Ripple
              controller={ripple}
              focusRingRadius="var(--_wide-navigation-rail-indicator-radius, 9999px)"
              state={{
                isFocusVisible: renderProps.isFocusVisible,
                isHovered: renderProps.isHovered,
              }}
            />
          </span>
          <span
            aria-hidden={hasLabel ? true : undefined}
            className="wide-navigation-rail-item__icon"
          >
            {icon}
          </span>
          {hasLabel ? (
            <span className="wide-navigation-rail-item__label">{label}</span>
          ) : null}
        </span>
      )}
    </NavigationItemHost>
  );
}

export interface WideNavigationRailLinkProps
  extends Omit<AriaLinkProps, 'children'>, WideNavigationRailItemStyleOptions {
  selected?: boolean;
  icon: ReactNode;
  label?: ReactNode;
  railExpanded?: boolean;
  iconPosition?: WideNavigationRailIconPosition;
}

/** Route-link counterpart with the same Material visuals and native link behavior. */
export function WideNavigationRailLink({
  selected = false,
  icon,
  label,
  railExpanded,
  iconPosition,
  selectedIconColor,
  selectedTopLabelColor,
  selectedStartLabelColor,
  indicatorColor,
  unselectedIconColor,
  unselectedLabelColor,
  className,
  style,
  render,
  onPressStart,
  onPressEnd,
  isDisabled,
  ...props
}: WideNavigationRailLinkProps) {
  const contextExpanded = useContext(WideNavigationRailExpandedContext);
  const expanded = railExpanded ?? contextExpanded;
  const effectiveIconPosition =
    iconPosition ?? (expanded ? ('start' as const) : ('top' as const));
  const horizontal = effectiveIconPosition === 'start';
  const hasLabel = label !== undefined;
  const ripple = useRipple({ origin: 'center' });
  const ripplePressProps = ripple.getPressProps({ onPressStart, onPressEnd });

  return (
    <AriaLink
      {...props}
      {...ripplePressProps}
      isDisabled={isDisabled}
      data-expanded={horizontal || undefined}
      data-has-label={hasLabel || undefined}
      data-icon-position={effectiveIconPosition}
      aria-current={selected ? 'page' : undefined}
      data-selected={selected || undefined}
      render={render}
      className={(renderProps) => {
        const userClassName =
          typeof className === 'function' ? className(renderProps) : className;
        return userClassName
          ? `wide-navigation-rail-item ${userClassName}`
          : 'wide-navigation-rail-item';
      }}
      style={(renderProps) => {
        const userStyle =
          typeof style === 'function' ? style(renderProps) : style;
        return {
          ...getWideNavigationRailItemStyle(
            selected,
            horizontal,
            hasLabel,
            {
              isHovered: renderProps.isHovered,
              isPressed: renderProps.isPressed,
              isFocusVisible: renderProps.isFocusVisible,
              isDisabled: renderProps.isDisabled,
            },
            {
              selectedIconColor,
              selectedTopLabelColor,
              selectedStartLabelColor,
              indicatorColor,
              unselectedIconColor,
              unselectedLabelColor,
            },
          ),
          ...userStyle,
        };
      }}
    >
      {(renderProps) => (
        <span className="wide-navigation-rail-item__layout">
          <span className="wide-navigation-rail-item__indicator-ripple">
            <span className="wide-navigation-rail-item__indicator" />
            <Ripple
              controller={ripple}
              focusRingRadius="var(--_wide-navigation-rail-indicator-radius, 9999px)"
              state={{
                isFocusVisible: renderProps.isFocusVisible,
                isHovered: renderProps.isHovered,
              }}
            />
          </span>
          <span
            aria-hidden={hasLabel ? true : undefined}
            className="wide-navigation-rail-item__icon"
          >
            {icon}
          </span>
          {hasLabel ? (
            <span className="wide-navigation-rail-item__label">{label}</span>
          ) : null}
        </span>
      )}
    </AriaLink>
  );
}
