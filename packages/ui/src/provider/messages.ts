/** Library-owned fallback text. Application content stays with its caller. */
export const defaultMessages = {
  datePicker: {
    selectDate: 'Select date',
    enterDate: 'Enter date',
    selectDates: 'Select dates',
    enterDates: 'Enter dates',
    noSelection: 'No date selected',
    inputMode: 'Switch to text input mode',
    calendarMode: 'Switch to calendar mode',
    chooseYear: 'Choose year',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    calendar: 'Date picker calendar',
    rangeCalendar: 'Date range picker calendar',
    date: 'Date',
    range: 'Date range',
    start: 'Start date',
    end: 'End date',
    invalidRange: 'End date must be on or after start date.',
  },
  timePicker: {
    selectField: 'Hour or minute',
    hour: 'Hour',
    minute: 'Minute',
    hourDial: 'Hour dial',
    minuteDial: 'Minute dial',
    period: 'AM or PM',
  },
  navigation: {
    primary: 'Primary navigation',
    menu: 'Navigation menu',
    panels: 'Navigation panels',
    tabs: 'Tabs',
  },
  common: {
    moreActions: 'More actions',
    moreOptions: 'More options',
    toggleOptions: 'Toggle options',
    options: 'Options',
    search: 'Search',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
  },
  dialog: {
    confirm: 'Confirm',
    cancel: 'Cancel',
    close: 'Close dialog',
    save: 'Save',
    selectDate: 'Select date',
    selectDates: 'Select dates',
    selectTime: 'Select time',
    switchToInput: 'Switch to numeric input',
    switchToPicker: 'Switch to time picker',
  },
  snackbar: {
    dismiss: 'Dismiss notification',
  },
  list: { reorderLabel: 'Reorderable list' },
  bottomSheet: {
    label: 'Bottom sheet',
    expand: 'Expand bottom sheet',
    collapse: 'Collapse bottom sheet',
    dismiss: 'Dismiss bottom sheet',
    dragHandle: 'Bottom sheet drag handle',
    show: 'Show bottom sheet',
  },
  paneExpansion: {
    proportionAnchor: (percent: number) => `${percent} percent`,
    startOffsetAnchor: (offset: number) => `${offset} DPs from start`,
    endOffsetAnchor: (offset: number) => `${offset} DPs from end`,
    currentSplit: (anchor: string) => `Current pane split, ${anchor}`,
    changeSplit: (anchor: string) => `Change pane split to ${anchor}`,
  },
  paneResize: {
    expandedState: 'expanded',
    collapsedState: 'collapsed',
    partiallyExpandedState: 'partially expanded',
    expandAction: 'expand',
    collapseAction: 'collapse',
    partiallyExpandAction: 'partially expand',
    describe: (state: string,
    action: string) => `${state}. ${action}`,
  },
  layout: {
    primaryPane: 'Primary pane',
    secondaryPane: 'Secondary pane',
    tertiaryPane: 'Tertiary pane',
    expansionHandle: 'Pane expansion drag handle',
  },
};

export type UIMessages = typeof defaultMessages;
export type UIMessageOverrides = { [Group in keyof UIMessages]?: Partial<UIMessages[Group]> };

function mergeGroup<T extends object>(parent: T, overrides?: Partial<T>): T {
  const defined = Object.fromEntries(
    Object.entries(overrides ?? {}).filter(([, value]) => value !== undefined),
  );
  return { ...parent, ...defined };
}

export function mergeMessages(
  parent: UIMessages,
  overrides?: UIMessageOverrides,
): UIMessages {
  return {
    datePicker: mergeGroup(parent.datePicker, overrides?.datePicker),
    timePicker: mergeGroup(parent.timePicker, overrides?.timePicker),
    navigation: mergeGroup(parent.navigation, overrides?.navigation),
    common: mergeGroup(parent.common, overrides?.common),
    dialog: mergeGroup(parent.dialog, overrides?.dialog),
    snackbar: mergeGroup(parent.snackbar, overrides?.snackbar),
    list: mergeGroup(parent.list, overrides?.list),
    bottomSheet: mergeGroup(parent.bottomSheet, overrides?.bottomSheet),
    paneExpansion: mergeGroup(parent.paneExpansion, overrides?.paneExpansion),
    paneResize: mergeGroup(parent.paneResize, overrides?.paneResize),
    layout: mergeGroup(parent.layout, overrides?.layout),
  };
}
