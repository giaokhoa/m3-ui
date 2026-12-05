import { ListDetailPaneScaffold, useListDetail } from '@m3-ui/ui/layout';
import {
  Button,
  ElevatedButton,
  FilledTonalButton,
  OutlinedButton,
  TextButton,
} from '@m3-ui/ui';
import { buttonShapesForSize } from '@m3-ui/ui/advanced';

export function ButtonBasicLiveExample() {
  return <Button onPress={() => {}}>Save changes</Button>;
}

export function ButtonVariantsLiveExample() {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <Button>Save</Button>
      <FilledTonalButton>Next</FilledTonalButton>
      <OutlinedButton>Back</OutlinedButton>
      <TextButton>Learn more</TextButton>
      <ElevatedButton>Open on image</ElevatedButton>
    </div>
  );
}

export function ButtonIconsLiveExample() {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <Button startIcon={<span>＋</span>}>Create</Button>
      <FilledTonalButton startIcon={<span>↗</span>}>Share</FilledTonalButton>
      <TextButton endIcon={<span>→</span>}>Learn more</TextButton>
    </div>
  );
}

export function ButtonSizesLiveExample() {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <Button size="extraSmall">Extra small</Button>
      <Button size="small">Small</Button>
      <Button size="medium">Medium</Button>
      <Button size="large">Large</Button>
      <Button size="extraLarge">Extra large</Button>
    </div>
  );
}

export function ButtonShapesLiveExample() {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <Button size="medium" shapes={buttonShapesForSize('medium')}>
        Round
      </Button>
      <Button size="medium" shapes={buttonShapesForSize('medium', 'square')}>
        Square
      </Button>
    </div>
  );
}

export function ButtonStatesLiveExample() {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
      }}
    >
      <Button>Enabled</Button>
      <Button isDisabled>Disabled</Button>
      <OutlinedButton>Keyboard focusable</OutlinedButton>
    </div>
  );
}

export function ListDetailLiveExample() {
  const messages = [
    {
      id: 'design',
      title: 'Review the design',
      body: 'The list and detail share one selection as the viewport changes.',
    },
    {
      id: 'schedule',
      title: 'Plan the next release',
      body: 'Back clears the selection and returns to the list on compact screens.',
    },
  ];
  const detail = useListDetail<string>();
  const selected = messages.find(
    (message) => message.id === detail.selectedKey,
  );

  return (
    <div style={{ width: '100%' }}>
      <TextButton onPress={detail.back} isDisabled={!detail.canGoBack}>
        Back to messages
      </TextButton>
      <ListDetailPaneScaffold
        {...detail.scaffoldProps}
        style={{ height: 300 }}
        listPane={
          <section aria-label="Messages" style={{ padding: 16 }}>
            <h3>Messages</h3>
            {messages.map((message) => (
              <div key={message.id}>
                <TextButton onPress={() => detail.open(message.id)}>
                  {message.title}
                </TextButton>
              </div>
            ))}
          </section>
        }
        detailPane={
          <section aria-label="Selected message" style={{ padding: 16 }}>
            <h3>{selected?.title ?? 'Choose a message'}</h3>
            <p>
              {selected?.body ??
                'Wider windows can show the list beside the detail.'}
            </p>
          </section>
        }
      />
    </div>
  );
}

export const liveExampleRegistry = {
  'list-detail': ListDetailLiveExample,
  'button-basic': ButtonBasicLiveExample,
  'button-variants': ButtonVariantsLiveExample,
  'button-icons': ButtonIconsLiveExample,
  'button-sizes': ButtonSizesLiveExample,
  'button-shapes': ButtonShapesLiveExample,
  'button-states': ButtonStatesLiveExample,
} as const;

export type LiveExampleId = keyof typeof liveExampleRegistry;
