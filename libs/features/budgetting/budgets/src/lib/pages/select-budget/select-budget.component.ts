import {
  Component,
  inject,
  OnInit,
  ViewChild,
  signal,
  computed,
  effect,
} from '@angular/core';
import { MatDialog } from '@angular/material/dialog';

import { cloneDeep as ___cloneDeep, flatMap as __flatMap } from 'lodash';
import { Observable, combineLatest, map, tap, firstValueFrom } from 'rxjs';

import { Logger } from '@iote/bricks-angular';

import {
  Budget,
  BudgetRecord,
  BudgetStatus,
  OrgBudgetsOverview,
} from '@app/model/finance/planning/budgets';

import {
  BudgetsStore,
  OrgBudgetsStore,
} from '@app/state/finance/budgetting/budgets';

import { CreateBudgetModalComponent } from '../../components/create-budget-modal/create-budget-modal.component';

@Component({
  selector: 'app-select-budget',
  templateUrl: './select-budget.component.html',
  styleUrls: [
    './select-budget.component.scss',
    '../../components/budget-view-styles.scss',
  ],
})
/** List of all active budgets on the system. */
export class SelectBudgetPageComponent implements OnInit {
  /** Overview which contains all budgets of an organisation */
  overview$ = signal<OrgBudgetsOverview | null>(null);
  sharedBudgets$ = signal<any[]>([]);
  allBudgets$ = signal<{ overview: BudgetRecord[]; budgets: any[] }>({
    overview: [],
    budgets: [],
  });
  updatingRecords = signal<Record<string, boolean>>({});
  firstValueFrom = signal<any>('');

  showFilter = false;

  // budgetsLoaded: boolean = false;

  private _budgets$$ = inject(BudgetsStore);
  private _orgBudgets$$ = inject(OrgBudgetsStore);
  private _dialog = inject(MatDialog);
  private _logger = inject(Logger);

  ngOnInit() {
    this.overview$ = this._orgBudgets$$.get();
    this.sharedBudgets$ = this._budgets$$.get();

    this.allBudgets$ = computed(() => {
      const flatOverview = __flatMap(this.overview$());
      const flatBudgets = __flatMap(this.sharedBudgets$());

      const transformedBudgets = flatBudgets.map((budget: any) => ({
        ...budget,
        endYear: budget.startYear + budget.duration - 1,
      }));

      return {
        overview: flatOverview,
        budgets: transformedBudgets,
      };
    });
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    // this.dataSource.filter = filterValue.trim().toLowerCase();
  }

  fieldsFilter(value: (Invoice) => boolean) {
    // this.filter$$.next(value);
  }

  toogleFilter(value) {
    // this.showFilter = value
  }

  openDialog(parent: Budget | false): void {
    const dialog = this._dialog.open(CreateBudgetModalComponent, {
      height: 'fit-content',
      width: '600px',
      data: parent != null ? parent : false,
    });

    dialog.afterClosed().subscribe(() => {
      // Dialog after action
      this._orgBudgets$$.get().subscribe((overview) => {
        this.overview$.set(overview);
      });
    });
  }

  /**
   * @TODO - Review and fix
   * Returns true if the budget can be activated */
  canPromote(record: BudgetRecord) {
    // Get's set on Budget Read from user privileges and budget status.
    return (record.budget as any).canBeActivated;
  }

  /** Activate budget -> Promote to be used in  */
  async setActive(record: BudgetRecord) {
    const toSave = ___cloneDeep(record.budget);

    // Clean up budget record values.
    delete (toSave as any).canBeActivated;
    delete (toSave as any).access;

    // Set Active
    toSave.status = BudgetStatus.InUse;

    const id = toSave.id as string;
    (record as unknown as { updating?: boolean }).updating = true;
    this.updatingRecords.update((u) => ({ ...u, [id]: true }));

    try {
      await firstValueFrom(this._budgets$$.update(toSave));
    } catch (error) {
      this._logger.error(() => `Failed to update budget ${id}: ${error}`);
    } finally {
      (record as unknown as { updating?: boolean }).updating = false;
      this.updatingRecords.update((u) => ({ ...u, [id]: false }));
    }
  }
}
