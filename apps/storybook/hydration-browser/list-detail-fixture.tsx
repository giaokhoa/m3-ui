import { Suspense, useEffect, useState, useTransition } from 'react';
import { ListDetailPaneScaffold, useListDetail } from '@m3-ui/ui/layout';

export function ListDetailFixture({ scenario }: { scenario: string }) {
  const [hydrated, setHydrated] = useState(false);
  const [controlledKey, setControlledKey] = useState<string | null>(null);
  const [acceptRequests, setAcceptRequests] = useState(false);
  const [requests, setRequests] = useState<Array<string | null>>([]);
  const [mounted, setMounted] = useState(true);
  useEffect(() => setHydrated(true), []);
  const controlled = scenario === 'list-detail-controlled';
  const request = (key: string | null) => {
    setRequests((previous) => [...previous, key]);
    if (acceptRequests) setControlledKey(key);
  };
  return (
    <>
      <output data-testid="hydration-status">
        {hydrated ? 'hydrated' : 'server'}
      </output>
      <output data-testid="selection-requests">
        {JSON.stringify(requests)}
      </output>
      {controlled ? (
        <>
          <button onClick={() => setAcceptRequests((value) => !value)}>
            {acceptRequests ? 'Reject requests' : 'Accept requests'}
          </button>
          <button onClick={() => setControlledKey('beta')}>
            External beta
          </button>
          <button onClick={() => setControlledKey(null)}>External list</button>
        </>
      ) : null}
      <button onClick={() => setMounted((value) => !value)}>
        {mounted ? 'Unmount list detail' : 'Mount list detail'}
      </button>
      {mounted ? (
        <Suspense fallback={<p>Loading selection</p>}>
          <Controller
            {...(controlled
              ? { selectedKey: controlledKey, onSelectionChange: request }
              : {
                  defaultSelectedKey:
                    scenario === 'list-detail-initial' ? 'alpha' : null,
                  onSelectionChange: request,
                })}
          />
        </Suspense>
      ) : null}
    </>
  );
}

const suspendedSelection = new Promise<never>(() => {});

function Controller(options: Parameters<typeof useListDetail<string>>[0]) {
  const controller = useListDetail<string>(options);
  const [suspendDetail, setSuspendDetail] = useState(false);
  const [isPending, startTransition] = useTransition();
  if (suspendDetail && controller.selectedKey === 'alpha')
    throw suspendedSelection;
  return (
    <>
      <output data-testid="selected-key">
        {controller.selectedKey ?? 'list'}
      </output>
      <output data-testid="can-go-back">{String(controller.canGoBack)}</output>
      <button onClick={() => controller.open('alpha')}>Open alpha</button>
      <button onClick={() => controller.open('beta')}>Open beta</button>
      <button onClick={controller.back}>Back to list</button>
      <button
        onClick={() => {
          controller.open('alpha');
          controller.back();
        }}
      >
        Open alpha then back
      </button>
      <button
        onClick={() => {
          controller.open('alpha');
          controller.open('alpha');
        }}
      >
        Open alpha twice
      </button>
      <button
        onClick={() =>
          startTransition(() => {
            controller.open('alpha');
            setSuspendDetail(true);
          })
        }
      >
        Open suspended alpha
      </button>
      <output data-testid="selection-pending">
        {isPending ? 'pending' : 'ready'}
      </output>
      <ListDetailPaneScaffold
        {...controller.scaffoldProps}
        style={{ width: '100%', height: 400 }}
        listPane={
          <section aria-label="Message list">
            <input aria-label="List filter" defaultValue="All messages" />
          </section>
        }
        detailPane={
          <section aria-label="Message detail">
            <h2>{controller.selectedKey ?? 'Choose a message'}</h2>
            <input aria-label="Draft reply" defaultValue="Draft" />
          </section>
        }
      />
    </>
  );
}
