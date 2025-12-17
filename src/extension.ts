import * as vscode from 'vscode';
import { phpUnserialize } from './phpUnserialize';

export function activate(context: vscode.ExtensionContext) {
  const disposable = vscode.commands.registerCommand(
    'php-serialized-to-json.convert',
    async () => {
      const editor = vscode.window.activeTextEditor;

      if (!editor) {
        vscode.window.showErrorMessage('No active editor found');
        return;
      }

      const selection = editor.selection;

      if (selection.isEmpty) {
        vscode.window.showErrorMessage('No text selected. Please select a PHP serialized string.');
        return;
      }

      const selectedText = editor.document.getText(selection);

      try {
        const parsed = phpUnserialize(selectedText.trim());
        const json = JSON.stringify(parsed, null, 2);

        await editor.edit((editBuilder) => {
          editBuilder.replace(selection, json);
        });

        vscode.window.showInformationMessage('Converted to JSON successfully');
      } catch (error) {
        if (error instanceof Error) {
          vscode.window.showErrorMessage(`Failed to parse PHP serialized string: ${error.message}`);
        } else {
          vscode.window.showErrorMessage('Failed to parse PHP serialized string');
        }
      }
    }
  );

  context.subscriptions.push(disposable);
}

export function deactivate() {}
