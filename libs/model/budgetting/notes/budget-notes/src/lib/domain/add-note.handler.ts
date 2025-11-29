import { HandlerTools } from '@iote/cqrs';
import { AddNoteToBudgetCommand } from './add-note.command';
import { FunctionContext, FunctionHandler } from '@ngfi/functions';
import { Notes } from '@app/model/finance/notes';

export interface ICommandHandler<TCommand> {
  execute: (command: TCommand) => Promise<void>;
}

export interface AddNoteToBudgetResult {
  success: boolean;
  noteId?: string;
  error?: string;
}

export class AddNoteToBudgetHandler extends FunctionHandler<
  AddNoteToBudgetCommand,
  AddNoteToBudgetResult
> {
  async execute(
    commandData: AddNoteToBudgetCommand,
    context: FunctionContext,
    tools: HandlerTools
  ): Promise<AddNoteToBudgetResult> {
    const { orgId, budgetId, content } = commandData;

    // Validation
    if (!orgId) return Promise.reject(new Error('Org ID is required.'));
    if (!budgetId) return Promise.reject(new Error('Budget ID is required.'));
    if (!content || !content.note || content.note.trim().length === 0)
      return Promise.reject(new Error('Note content cannot be empty.'));

    try {
      const repo = tools.getRepository<Notes>(
        `orgs/${orgId}/budgets/${budgetId}/config`
      );

      await repo.write(content as Notes, 'notes');

      return { success: true, noteId: `notes-${content.id}` };
    } catch (error: Error | unknown) {
      const message =
        error instanceof Error ? error.message : JSON.stringify(error);
      return { success: false, error: message || 'Unknown error occurred' };
    }
  }
}
