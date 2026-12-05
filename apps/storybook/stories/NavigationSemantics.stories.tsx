import {
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ReactNode,
} from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ModalWideNavigationRail,
  useWideNavigationRailState,
  NavigationBar,
  NavigationBarItem,
  NavigationBarLink,
  NavigationDrawerItem,
  NavigationDrawerLink,
  NavigationDrawerList,
  NavigationPanel,
  NavigationRail,
  NavigationRailItem,
  NavigationRailLink,
  PermanentDrawerSheet,
  WideNavigationRail,
  WideNavigationRailItem,
  WideNavigationRailLink,
  type NavigationSelectionProps,
} from '@m3-ui/ui';

const meta = {
  title: 'Components/NavigationSemantics',
  parameters: { layout: 'fullscreen' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;
type Family = 'bar' | 'rail' | 'wide' | 'drawer';

const icon = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 4h16v16H4z" />
  </svg>
);
const destinations = [
  { id: 'home', label: 'Home' },
  { id: 'disabled', label: 'Unavailable', disabled: true },
  { id: 'search', label: 'Search' },
  { id: 'saved', label: 'Saved' },
];

function PanelNavigation({
  family,
  automatic = false,
  rtl = false,
}: {
  family: Family;
  automatic?: boolean;
  rtl?: boolean;
}) {
  const [selectedKey, setSelectedKey] = useState<string | number>('home');
  const [pressCount, setPressCount] = useState(0);
  const [focusCount, setFocusCount] = useState(0);
  const customRef = useRef<HTMLButtonElement | null>(null);
  const shared: NavigationSelectionProps & { 'aria-label': string } = {
    selectedKey,
    onSelectionChange: setSelectedKey,
    keyboardActivation: automatic ? 'automatic' : 'manual',
    'aria-label': 'Library sections',
    panels: destinations.map((destination) => (
      <NavigationPanel key={destination.id} id={destination.id}>
        <p>{destination.label} content</p>
        <NavigationDrawerItem>Action in {destination.label}</NavigationDrawerItem>
      </NavigationPanel>
    )),
  };

  const items = destinations.map((destination) => {
    const itemProps = {
      id: destination.id,
      isDisabled: destination.disabled,
      icon,
      onPress: () => setPressCount((value) => value + 1),
    };
    if (family === 'drawer') {
      return (
        <NavigationDrawerItem key={destination.id} {...itemProps}>
          {destination.label}
        </NavigationDrawerItem>
      );
    }
    if (family === 'rail') {
      return (
        <NavigationRailItem
          key={destination.id}
          {...itemProps}
          label={destination.label}
        />
      );
    }
    if (family === 'wide') {
      return (
        <WideNavigationRailItem
          key={destination.id}
          {...itemProps}
          label={destination.label}
        />
      );
    }
    return (
      <NavigationBarItem
        key={destination.id}
        {...itemProps}
        label={destination.label}
        alwaysShowLabel={false}
        className={({ isFocused }) =>
          isFocused ? 'custom-focused' : 'custom-idle'
        }
        style={() => ({ outlineOffset: 7 })}
        onFocus={() => setFocusCount((value) => value + 1)}
        render={(props) => (
          <button
            {...props}
            data-custom-host="true"
            ref={(node) => {
              customRef.current = node;
              if (typeof props.ref === 'function') return props.ref(node);
              if (props.ref) props.ref.current = node;
            }}
          />
        )}
      />
    );
  });
  let navigation: ReactNode;
  if (family === 'drawer')
    navigation = (
      <PermanentDrawerSheet>
        <NavigationDrawerList {...shared}>{items}</NavigationDrawerList>
      </PermanentDrawerSheet>
    );
  else if (family === 'rail')
    navigation = <NavigationRail {...shared}>{items}</NavigationRail>;
  else if (family === 'wide')
    navigation = <WideNavigationRail {...shared}>{items}</WideNavigationRail>;
  else navigation = <NavigationBar {...shared}>{items}</NavigationBar>;

  return (
    <main
      dir={rtl ? 'rtl' : 'ltr'}
      style={{ padding: 24, display: 'grid', gap: 16 }}
    >
      <button>Before navigation</button>
      {navigation}
      <button>After navigation</button>
      <output aria-label="Selection">{String(selectedKey)}</output>
      <output aria-label="Press count">{pressCount}</output>
      <output aria-label="Focus count">{focusCount}</output>
    </main>
  );
}

export const BarPanels: Story = {
  render: () => <PanelNavigation family="bar" />,
};
export const RailPanels: Story = {
  render: () => <PanelNavigation family="rail" />,
};
export const WideRailPanels: Story = {
  render: () => <PanelNavigation family="wide" />,
};
export const DrawerPanels: Story = {
  render: () => <PanelNavigation family="drawer" />,
};
export const AutomaticPanels: Story = {
  render: () => <PanelNavigation family="bar" automatic />,
};
export const RtlPanels: Story = {
  render: () => <PanelNavigation family="bar" rtl />,
};

export const RouteLinks: Story = {
  render: () => (
    <main style={{ padding: 24, display: 'grid', gap: 16 }}>
      <NavigationBar itemSemantics="links" aria-label="Bar routes">
        <NavigationBarLink selected href="#home" icon={icon} label="Home" />
        <NavigationBarLink
          href="#search"
          icon={icon}
          label="Search"
          render={(props) => (
            <a
              {...(props as ComponentPropsWithRef<'a'>)}
              data-router-link="true"
            />
          )}
        />
        <NavigationBarLink
          href="#disabled"
          icon={icon}
          label="Unavailable"
          isDisabled
        />
      </NavigationBar>
      <NavigationRail itemSemantics="links" aria-label="Rail routes">
        <NavigationRailLink selected href="#home" icon={icon} label="Home" />
        <NavigationRailLink href="#search" icon={icon} label="Search" />
      </NavigationRail>
      <WideNavigationRail itemSemantics="links" aria-label="Wide rail routes">
        <WideNavigationRailLink
          selected
          href="#home"
          icon={icon}
          label="Home"
        />
        <WideNavigationRailLink href="#search" icon={icon} label="Search" />
      </WideNavigationRail>
      <PermanentDrawerSheet aria-label="Drawer routes">
        <NavigationDrawerList itemSemantics="links">
          <NavigationDrawerLink selected href="#home" icon={icon}>
            Home
          </NavigationDrawerLink>
          <NavigationDrawerLink href="#search" icon={icon}>
            Search
          </NavigationDrawerLink>
        </NavigationDrawerList>
      </PermanentDrawerSheet>
    </main>
  ),
};

function StandaloneItem() {
  const [selected, setSelected] = useState(false);
  return (
    <NavigationDrawerItem
      selected={selected}
      onPress={() => setSelected((value) => !value)}
    >
      Toggle section
    </NavigationDrawerItem>
  );
}
export const StandaloneAction: Story = { render: () => <StandaloneItem /> };

function WrappedItem({ id, label }: { id?: string | number; label: string }) {
  return <NavigationBarItem id={id} icon={icon} label={label} />;
}

export const UncontrolledWrappedItems: Story = {
  render: () => (
    <main>
      <NavigationBar
        aria-label="Wrapped sections"
        defaultSelectedKey={2}
        panels={
          <>
            <NavigationPanel id={1}>First content</NavigationPanel>
            <NavigationPanel id={2}>Second content</NavigationPanel>
          </>
        }
      >
        <>
          <WrappedItem id={1} label="First" />
          <>
            <WrappedItem id={2} label="Second" />
          </>
        </>
      </NavigationBar>
    </main>
  ),
};

function ModalSelectionDemo({ links = false }: { links?: boolean }) {
  const state = useWideNavigationRailState();
  return (
    <main style={{ height: 480 }}>
      <button onClick={() => state.expand()}>Expand navigation</button>
      <ModalWideNavigationRail
        aria-label="Modal destinations"
        state={state}
        itemSemantics={links ? 'links' : 'tabs'}
        defaultSelectedKey="home"
      >
        {links ? (
          <>
            <WideNavigationRailLink
              selected
              href="#home"
              icon={icon}
              label="Home"
            />
            <WideNavigationRailLink href="#search" icon={icon} label="Search" />
          </>
        ) : (
          <>
            <WideNavigationRailItem id="home" icon={icon} label="Home" />
            <WideNavigationRailItem id="search" icon={icon} label="Search" />
          </>
        )}
      </ModalWideNavigationRail>
    </main>
  );
}
export const ModalSelection: Story = { render: () => <ModalSelectionDemo /> };
export const ModalRouteLinks: Story = {
  render: () => <ModalSelectionDemo links />,
};
