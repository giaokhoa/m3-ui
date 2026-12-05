import { useUI } from '../../provider/UIContext';
import clsx from 'clsx';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import {
  Link as AriaLink,
  type LinkProps as AriaLinkProps,
  type ButtonProps as AriaButtonProps,
} from 'react-aria-components';
import {
  NavigationCollection,
  NavigationItemHost,
  type NavigationSelectionProps,
} from './NavigationCollection';
import { Ripple, useRipple } from '../../internal/ripple';
import {
  getNavigationBarItemStyle,
  getNavigationBarStyle,
  type NavigationBarItemStyleOptions,
  type NavigationBarStyleOptions,
} from './NavigationBar.defaults';
import './navigation-bar.css';

export interface NavigationBarProps
  extends
    Omit<HTMLAttributes<HTMLElement>, 'color'>,
    NavigationBarStyleOptions,
    NavigationSelectionProps {}

export interface NavigationBarItemProps
  extends
    Omit<AriaButtonProps, 'children' | 'id'>,
    NavigationBarItemStyleOptions {
  /** Collection key; pair with the same NavigationPanel id in tab mode. */
  id?: string | number;
  selected?: boolean;
  icon: ReactNode;
  label?: ReactNode;
  alwaysShowLabel?: boolean;
}

export function NavigationBar({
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
}: NavigationBarProps) {
  const { messages } = useUI();
  const ariaLabel = ariaLabelProp ?? messages.navigation.primary;

  const navigationStyle = {
    ...getNavigationBarStyle({ containerColor, contentColor }),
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
      orientation="horizontal"
      label={ariaLabel}
      className="navigation-bar__items"
      render={(items) => (
        <nav
          {...props}
          aria-label={ariaLabel}
          className={clsx('navigation-bar', className)}
          style={navigationStyle}
        >
          {items}
        </nav>
      )}
    >
      {children}
    </NavigationCollection>
  );
}

export function NavigationBarItem({
  selected = false,
  icon,
  label,
  alwaysShowLabel = true,
  selectedIconColor,
  selectedLabelColor,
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
}: NavigationBarItemProps) {
  const ripple = useRipple({ origin: 'center' });
  const ripplePressProps = ripple.getPressProps({ onPressStart, onPressEnd });

  return (
    <NavigationItemHost
      {...props}
      {...ripplePressProps}
      isDisabled={isDisabled}
      hideUnselectedLabel={!alwaysShowLabel}
      selected={selected}
      render={render}
      className={(renderProps) => {
        const userClassName =
          typeof className === 'function' ? className(renderProps) : className;
        return userClassName
          ? `navigation-bar-item ${userClassName}`
          : 'navigation-bar-item';
      }}
      style={(renderProps) => {
        const userStyle =
          typeof style === 'function' ? style(renderProps) : style;
        return {
          ...getNavigationBarItemStyle(
            selected,
            {
              isHovered: renderProps.isHovered,
              isPressed: renderProps.isPressed,
              isFocusVisible: renderProps.isFocusVisible,
              isDisabled: renderProps.isDisabled,
            },
            {
              selectedIconColor,
              selectedLabelColor,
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
        <span className="navigation-bar-item__layout">
          <span className="navigation-bar-item__indicator-ripple">
            <span className="navigation-bar-item__indicator" />
            <Ripple
              controller={ripple}
              focusRingRadius="var(--_navigation-bar-indicator-radius)"
              state={{
                isFocusVisible: renderProps.isFocusVisible,
                isHovered: renderProps.isHovered,
              }}
            />
            <span
              aria-hidden={label !== undefined ? true : undefined}
              className="navigation-bar-item__icon"
            >
              {icon}
            </span>
          </span>
          {label !== undefined ? (
            <span className="navigation-bar-item__label">{label}</span>
          ) : null}
        </span>
      )}
    </NavigationItemHost>
  );
}

export interface NavigationBarLinkProps
  extends Omit<AriaLinkProps, 'children'>, NavigationBarItemStyleOptions {
  selected?: boolean;
  icon: ReactNode;
  label?: ReactNode;
  alwaysShowLabel?: boolean;
}

/** Route-link counterpart with the same Material visuals and native link behavior. */
export function NavigationBarLink({
  selected = false,
  icon,
  label,
  alwaysShowLabel = true,
  selectedIconColor,
  selectedLabelColor,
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
}: NavigationBarLinkProps) {
  const ripple = useRipple({ origin: 'center' });
  const ripplePressProps = ripple.getPressProps({ onPressStart, onPressEnd });

  return (
    <AriaLink
      {...props}
      {...ripplePressProps}
      isDisabled={isDisabled}
      data-label-hidden={(!alwaysShowLabel && !selected) || undefined}
      aria-current={selected ? 'page' : undefined}
      data-selected={selected || undefined}
      render={render}
      className={(renderProps) => {
        const userClassName =
          typeof className === 'function' ? className(renderProps) : className;
        return userClassName
          ? `navigation-bar-item ${userClassName}`
          : 'navigation-bar-item';
      }}
      style={(renderProps) => {
        const userStyle =
          typeof style === 'function' ? style(renderProps) : style;
        return {
          ...getNavigationBarItemStyle(
            selected,
            {
              isHovered: renderProps.isHovered,
              isPressed: renderProps.isPressed,
              isFocusVisible: renderProps.isFocusVisible,
              isDisabled: renderProps.isDisabled,
            },
            {
              selectedIconColor,
              selectedLabelColor,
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
        <span className="navigation-bar-item__layout">
          <span className="navigation-bar-item__indicator-ripple">
            <span className="navigation-bar-item__indicator" />
            <Ripple
              controller={ripple}
              focusRingRadius="var(--_navigation-bar-indicator-radius)"
              state={{
                isFocusVisible: renderProps.isFocusVisible,
                isHovered: renderProps.isHovered,
              }}
            />
            <span
              aria-hidden={label !== undefined ? true : undefined}
              className="navigation-bar-item__icon"
            >
              {icon}
            </span>
          </span>
          {label !== undefined ? (
            <span className="navigation-bar-item__label">{label}</span>
          ) : null}
        </span>
      )}
    </AriaLink>
  );
}
