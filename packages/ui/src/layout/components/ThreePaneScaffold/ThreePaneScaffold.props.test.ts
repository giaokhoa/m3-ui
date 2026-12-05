import { expectTypeOf, it } from 'vitest';
import type { ThreePaneScaffoldValue } from '../../adaptive/threePaneScaffold';
import type { ThreePaneScaffoldState } from '../../adaptive/threePaneScaffoldState';
import type { ListDetailPaneScaffoldProps } from '../ListDetailPaneScaffold/ListDetailPaneScaffold';
import type { SupportingPaneScaffoldProps } from '../SupportingPaneScaffold/SupportingPaneScaffold';
import type { ThreePaneScaffoldProps } from './ThreePaneScaffold';

type Common<Props> = Omit<Props, 'value' | 'scaffoldState'>;
type Controlled<Props> = Common<Props> & { value: ThreePaneScaffoldValue };
type ControllerOwned<Props> = Common<Props> & { scaffoldState: ThreePaneScaffoldState };
type Both<Props> = Controlled<Props> & ControllerOwned<Props>;

it('accepts exactly one state owner through every canonical scaffold', () => {
  expectTypeOf<Controlled<ThreePaneScaffoldProps>>().toExtend<ThreePaneScaffoldProps>();
  expectTypeOf<ControllerOwned<ThreePaneScaffoldProps>>().toExtend<ThreePaneScaffoldProps>();
  expectTypeOf<Both<ThreePaneScaffoldProps>>().not.toExtend<ThreePaneScaffoldProps>();
  expectTypeOf<Common<ThreePaneScaffoldProps>>().not.toExtend<ThreePaneScaffoldProps>();
  expectTypeOf<Controlled<ListDetailPaneScaffoldProps>>().toExtend<ListDetailPaneScaffoldProps>();
  expectTypeOf<ControllerOwned<ListDetailPaneScaffoldProps>>().toExtend<ListDetailPaneScaffoldProps>();
  expectTypeOf<Both<ListDetailPaneScaffoldProps>>().not.toExtend<ListDetailPaneScaffoldProps>();
  expectTypeOf<Common<ListDetailPaneScaffoldProps>>().not.toExtend<ListDetailPaneScaffoldProps>();
  expectTypeOf<Controlled<SupportingPaneScaffoldProps>>().toExtend<SupportingPaneScaffoldProps>();
  expectTypeOf<ControllerOwned<SupportingPaneScaffoldProps>>().toExtend<SupportingPaneScaffoldProps>();
  expectTypeOf<Both<SupportingPaneScaffoldProps>>().not.toExtend<SupportingPaneScaffoldProps>();
  expectTypeOf<Common<SupportingPaneScaffoldProps>>().not.toExtend<SupportingPaneScaffoldProps>();
});
