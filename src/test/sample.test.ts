import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';
import { Sapui5DefinitionProvider } from '../definitionProvider';

/**
 * Drives the provider against the real, shipped `sample/` app so the example
 * files a user opens by hand are proven to navigate correctly.
 */
suite('Sample app navigation', () => {
	// out/test/sample.test.js -> project root is two levels up.
	const sampleRoot = path.resolve(__dirname, '..', '..', 'sample', 'webapp');

	async function navigate(
		viewRel: string,
		handler: string,
	): Promise<vscode.LocationLink> {
		const viewPath = path.join(sampleRoot, viewRel);
		const document = await vscode.workspace.openTextDocument(vscode.Uri.file(viewPath));
		const offset = document.getText().indexOf(handler) + Math.floor(handler.length / 2);
		const links = await new Sapui5DefinitionProvider().provideDefinition(
			document,
			document.positionAt(offset),
			new vscode.CancellationTokenSource().token,
		);
		assert.ok(links && links.length === 1, `expected a definition link for "${handler}"`);
		return links![0];
	}

	function lineText(fsPath: string, line: number): string {
		return fs.readFileSync(fsPath, 'utf8').split(/\r?\n/)[line];
	}

	test('Main.view.xml -> Main.controller.js (onSayHello)', async () => {
		const link = await navigate(path.join('view', 'Main.view.xml'), 'onSayHello');
		assert.strictEqual(path.basename(link.targetUri.fsPath), 'Main.controller.js');
		assert.ok(
			lineText(link.targetUri.fsPath, link.targetSelectionRange!.start.line).includes('onSayHello'),
			'target line should define onSayHello',
		);
	});

	test('Main.view.xml leading-dot handler (.onOpenDialog)', async () => {
		const link = await navigate(path.join('view', 'Main.view.xml'), 'onOpenDialog');
		assert.ok(lineText(link.targetUri.fsPath, link.targetSelectionRange!.start.line).includes('onOpenDialog'));
	});

	test('Detail.view.xml -> Detail.controller.ts (onSave)', async () => {
		const link = await navigate(path.join('view', 'Detail.view.xml'), 'onSave');
		assert.strictEqual(path.basename(link.targetUri.fsPath), 'Detail.controller.ts');
		assert.ok(lineText(link.targetUri.fsPath, link.targetSelectionRange!.start.line).includes('onSave'));
	});

	test('controllerName value links to the JS controller class (from any segment)', async () => {
		// Hover the "controller" segment, not the final "Main".
		const link = await navigate(path.join('view', 'Main.view.xml'), 'sample.controller.Main');
		assert.strictEqual(path.basename(link.targetUri.fsPath), 'Main.controller.js');
		assert.ok(
			lineText(link.targetUri.fsPath, link.targetSelectionRange!.start.line).includes('Controller.extend'),
			'should land on the Controller.extend(...) call',
		);
	});

	test('controllerName value links to the TS controller class', async () => {
		const link = await navigate(path.join('view', 'Detail.view.xml'), 'sample.controller.Detail');
		assert.strictEqual(path.basename(link.targetUri.fsPath), 'Detail.controller.ts');
		assert.ok(
			lineText(link.targetUri.fsPath, link.targetSelectionRange!.start.line).includes('class Detail'),
			'should land on the class declaration',
		);
	});
});
