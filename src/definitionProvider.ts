import * as fs from 'fs';
import * as vscode from 'vscode';
import { findHandlerAtOffset } from './core/handlerParser';
import { findControllerDefinition, findMethodInController } from './core/methodFinder';
import {
	buildCandidatePaths,
	controllerBaseName,
	controllerNameTail,
	extractControllerName,
	findControllerNameAtOffset,
	type ControllerNameMatch,
} from './core/controllerResolver';

/**
 * Resolve the absolute path of the controller file backing a view/fragment.
 * Probes the derived candidate paths first (fast, works outside a workspace),
 * then falls back to a workspace-wide glob search.
 */
export async function resolveControllerPath(
	viewFsPath: string,
	controllerName: string | undefined,
): Promise<string | undefined> {
	for (const candidate of buildCandidatePaths(viewFsPath, controllerName)) {
		if (fileExists(candidate)) {
			return candidate;
		}
	}

	if (controllerName) {
		const base = controllerBaseName(controllerName);
		const tail = controllerNameTail(controllerName).toLowerCase();
		const matches = await vscode.workspace.findFiles(
			`**/${base}.controller.{ts,js}`,
			'**/node_modules/**',
			20,
		);
		if (matches.length > 0) {
			// Prefer a result whose path also matches the controller-name tail
			// (folder + base), otherwise take the first hit.
			const best =
				matches.find((uri) => uri.fsPath.replace(/\\/g, '/').toLowerCase().includes(tail)) ??
				matches[0];
			return best.fsPath;
		}
	}

	return undefined;
}

function fileExists(fsPath: string): boolean {
	try {
		return fs.statSync(fsPath).isFile();
	} catch {
		return false;
	}
}

/**
 * Provides "jump to controller method" navigation for event-handler references
 * in SAPUI5 XML views and fragments. Because VS Code renders any location a
 * `DefinitionProvider` returns as a Ctrl/Cmd-hover hyperlink, implementing this
 * single provider gives us the required clickable-link UX for free.
 */
export class Sapui5DefinitionProvider implements vscode.DefinitionProvider {
	async provideDefinition(
		document: vscode.TextDocument,
		position: vscode.Position,
		token: vscode.CancellationToken,
	): Promise<vscode.LocationLink[] | undefined> {
		const text = document.getText();
		const offset = document.offsetAt(position);

		// Case 1: the cursor is inside the view's `controllerName` value — link the
		// whole value to the controller's class definition.
		const nameRef = findControllerNameAtOffset(text, offset);
		if (nameRef) {
			return this.linkControllerName(document, nameRef, token);
		}

		// Case 2: the cursor is on an event-handler value — link it to the method.
		const handler = findHandlerAtOffset(text, offset);
		if (!handler) {
			return undefined;
		}

		const controllerName = extractControllerName(text);
		const controllerPath = await resolveControllerPath(document.uri.fsPath, controllerName);
		if (!controllerPath || token.isCancellationRequested) {
			return undefined;
		}

		const controllerDoc = await vscode.workspace.openTextDocument(vscode.Uri.file(controllerPath));
		const location = findMethodInController(controllerDoc.getText(), handler.methodName);
		if (!location) {
			// Method not found: stay silent (no hyperlink) rather than sending the
			// user to an arbitrary spot. Prevents false positives on non-handler
			// attributes such as `type="Emphasized"`.
			return undefined;
		}

		const targetPos = new vscode.Position(location.line, location.column);
		const targetSelectionRange = new vscode.Range(
			targetPos,
			new vscode.Position(location.line, location.column + handler.methodName.length),
		);

		return [
			{
				originSelectionRange: new vscode.Range(
					document.positionAt(handler.nameStart),
					document.positionAt(handler.nameEnd),
				),
				targetUri: controllerDoc.uri,
				targetRange: targetSelectionRange,
				targetSelectionRange,
			},
		];
	}

	/**
	 * Build a definition link that turns the entire `controllerName` value into a
	 * single hyperlink pointing at the controller's class definition.
	 */
	private async linkControllerName(
		document: vscode.TextDocument,
		nameRef: ControllerNameMatch,
		token: vscode.CancellationToken,
	): Promise<vscode.LocationLink[] | undefined> {
		const controllerPath = await resolveControllerPath(document.uri.fsPath, nameRef.controllerName);
		if (!controllerPath || token.isCancellationRequested) {
			return undefined;
		}

		const controllerDoc = await vscode.workspace.openTextDocument(vscode.Uri.file(controllerPath));
		const target = findControllerDefinition(controllerDoc.getText(), nameRef.controllerName);
		const targetPos = new vscode.Position(target.line, target.column);
		const targetSelectionRange = new vscode.Range(
			targetPos,
			new vscode.Position(target.line, target.column + target.length),
		);

		return [
			{
				// The whole value is underlined, so hovering any segment lights up
				// the entire `controllerName`.
				originSelectionRange: new vscode.Range(
					document.positionAt(nameRef.valueStart),
					document.positionAt(nameRef.valueEnd),
				),
				targetUri: controllerDoc.uri,
				targetRange: targetSelectionRange,
				targetSelectionRange,
			},
		];
	}
}
