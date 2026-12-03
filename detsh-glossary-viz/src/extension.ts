import * as vscode from 'vscode';
import { GlossaryPanelManager } from './panel';

export function activate(context: vscode.ExtensionContext): void {
  const manager = new GlossaryPanelManager(context);

  context.subscriptions.push(
    manager,
    vscode.commands.registerCommand('detshGlossary.openPreview', () => manager.openPreview()),
    vscode.commands.registerCommand('detshGlossary.refresh', () => manager.refreshActive()),
  );
}

export function deactivate(): void {
  // Resources are disposed through the extension context subscriptions.
}
