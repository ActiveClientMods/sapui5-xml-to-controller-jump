// SAPUI5 "XML to Controller Jump" — lets you Ctrl/Cmd-click an event-handler
// reference in an XML view or fragment and land on the controller method.
import * as vscode from 'vscode';
import { Sapui5DefinitionProvider } from './definitionProvider';

// Register the definition provider for XML documents, both by language id and by
// file pattern so SAPUI5 views/fragments are covered regardless of how the
// language is detected.
const DOCUMENT_SELECTORS: vscode.DocumentSelector = [
	{ language: 'xml', scheme: 'file' },
	{ pattern: '**/*.xml', scheme: 'file' },
];

export function activate(context: vscode.ExtensionContext) {
	context.subscriptions.push(
		vscode.languages.registerDefinitionProvider(DOCUMENT_SELECTORS, new Sapui5DefinitionProvider()),
	);
}

export function deactivate() {}
