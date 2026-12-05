import { useUI } from '../../provider/UIContext';
import clsx from 'clsx';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { type ButtonProps as AriaButtonProps } from 'react-aria-components';
import {
  NavigationCollection,
  NavigationItemHost,
  type NavigationSelectionProps,
} from '../NavigationBar/NavigationCollection';
import { Ripple, useRipple } from '../../internal/ripple';
import {
  getNavigationRailItemStyle,
  getNavigationRailStyle,
  type NavigationRailItemStyleOptions,
  type NavigationRailStyleOptions,
} from './NavigationRail.defaults';
import './navigation-rail.css';

export interface NavigationRailProps
  extends
    Omit<HTMLAttributes<HTMLElement>, 'color'>,
    NavigationRailStyleOptions,
    NavigationSelectionProps {
  header?: ReactNode;
}

export interface NavigationRailItemProps
  extends
    Omit<AriaButtonProps, 'children' | 'id'>,
    NavigationRailItemStyleOptions {
  /** Collection key; pair with the same NavigationPanel id in tab mode. */
  id?: string | number;
  selected?: boolean;
  icon: ReactNode;
  label?: ReactNode;
  alwaysShowLabel?: boolean;
}

export function NavigationRail({
  containerColor,
  contentColor,
  header,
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
}: NavigationRailProps) {
  const { messages } = useUI();
  const ariaLabel = ariaLabelProp ?? messages.navigation.primary;

  const navigationStyle = {
    ...getNavigationRailStyle({ containerColor, contentColor }),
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
      className="navigation-rail__items"
      render={(items) => (
        <nav
          {...props}
          aria-label={ariaLabel}
          className={clsx('navigation-rail', className)}
          style={navigationStyle}
        >
          <div className="navigation-rail__content">
            {header !== undefined ? (
              <>
                <div className="navigation-rail__header">{header}</div>
                <div
                  aria-hidden="true"
                  className="navigation-rail__header-spacer"
                />
              </>
            ) : null}
            {items}
          </div>
        </nav>
      )}
    >
      {children}
    </NavigationCollection>
  );
}

export function NavigationRailItem({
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
}: NavigationRailItemProps) {
  const ripple = useRipple({ origin: 'center' });
  const hasLabel = label !== undefined;
  const ripplePressProps = ripple.getPressProps({ onPressStart, onPressEnd });

  return (
    <NavigationItemHost
      {...props}
      {...ripplePressProps}
      isDisabled={isDisabled}
      data-has-label={hasLabel || undefined}
      hideUnselectedLabel={hasLabel && !alwaysShowLabel}
      selected={selected}
      render={render}
      className={(renderProps) => {
        const userClassName =
          typeof className === 'function' ? className(renderProps) : className;
        return userClassName
          ? `navigation-rail-item ${userClassName}`
          : 'navigation-rail-item';
      }}
      style={(renderProps) => {
        const userStyle =
          typeof style === 'function' ? style(renderProps) : style;
        return {
          ...getNavigationRailItemStyle(
            selected,
            hasLabel,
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
        <span className="navigation-rail-item__layout">
          <span className="navigation-rail-item__indicator-ripple">
            <span className="navigation-rail-item__indicator" />
            <Ripple
              controller={ripple}
              focusRingRadius="var(--_navigation-rail-indicator-radius)"
              state={{
                isFocusVisible: renderProps.isFocusVisible,
                isHovered: renderProps.isHovered,
              }}
            />
            <span
              aria-hidden={hasLabel ? true : undefined}
              className="navigation-rail-item__icon"
            >
              {icon}
            </span>
          </span>
          {hasLabel ? (
            <span className="navigation-rail-item__label">{label}</span>
          ) : null}
        </span>
      )}
    </NavigationItemHost>
  );
}
