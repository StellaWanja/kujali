import { Notes } from '@app/model/finance/notes';

export class AddNoteToBudgetCommand {
  public readonly orgId: string;
  public readonly budgetId: string;
  public readonly content: Notes;
  public readonly createdBy?: string;

  constructor(
    orgId: string,
    budgetId: string,
    content: Notes,
    createdBy?: string
  ) {
    this.orgId = orgId;
    this.budgetId = budgetId;
    this.content = content;
    this.createdBy = createdBy;
  }
}
