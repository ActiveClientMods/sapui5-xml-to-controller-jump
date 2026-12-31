import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { Sapui5DefinitionProvider, resolveControllerPath } from '../definitionProvider';

/**
 * Integration tests that drive the real DefinitionProvider (and the VS Code
 * text-document API) against hermetic fixture files written to a temp folder.
 */
suite('Sapui5DefinitionProvider (integration)', () => {
	let tmpRoot: string;
	let viewPath: string;

	const view = [
		'<mvc:View controllerName="test.app.controller.Main" xmlns:mvc="sap.ui.core.mvc" xmlns="sap.m">',
		'\t<Button press="onSave" text="Save"/>',
		'\t<Button press=".onCancel"/>',
		'\t<Button press="onMissing"/>',
		'</mvc:View>',
	].join('\n');

	const controller = [
		'sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {',
		'\t"use strict";',
		'\treturn Controller.extend("test.app.controller.Main", {',
		'\t\tonSave: function (oEvent) {',
		'\t\t\tthis._doSave();',
		'\t\t},',
		'\t\tonCancel: function () {}',
		'\t});',
		'});',
	].join('\n');

	suiteSetup(() => {
		tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ui5jump-'));
		const webapp = path.join(tmpRoot, 'webapp');
		fs.mkdirSync(path.join(webapp, 'view'), { recursive: true });
		fs.mkdirSync(path.join(webapp, 'controller'), { recursive: true });

		viewPath = path.join(webapp, 'view', 'Main.view.xml');
		fs.writeFileSync(viewPath, view, 'utf8');
		fs.writeFileSync(path.join(webapp, 'controller', 'Main.controller.js'), controller, 'utf8');
	});

	suiteTeardown(() => {
		fs.rmSync(tmpRoot, { recursive: true, force: true });
	});

	async function definitionAt(needle: string, sub = needle): Promise<vscode.LocationLink[] | undefined> {
		const document = await vscode.workspace.openTextDocument(vscode.Uri.file(viewPath));
		const offset = view.indexOf(needle) + needle.indexOf(sub) + 1;
		const position = document.positionAt(offset);
		const provider = new Sapui5DefinitionProvider();
		return provider.provideDefinition(document, position, new vscode.CancellationTokenSource().token);
	}

	test('resolves the controller file from the view path + name', async () => {
		const resolved = await resolveControllerPath(viewPath, 'test.app.controller.Main');
		assert.ok(resolved, 'controller should resolve');
		assert.strictEqual(path.basename(resolved!), 'Main.controller.js');
	});

	test('navigates to the method definition line', async () => {
		const links = await definitionAt('press="onSave"', 'onSave');
		assert.ok(links && links.length === 1, 'expected one definition link');
		const link = links![0];
		assert.strictEqual(path.basename(link.targetUri.fsPath), 'Main.controller.js');
		// onSave is defined on line index 3 (0-based) of the controller.
		assert.strictEqual(link.targetSelectionRange!.start.line, 3);
	});

	test('handles a leading-dot handler reference', async () => {
		const links = await definitionAt('press=".onCancel"', 'onCancel');
		assert.ok(links && links.length === 1);
		assert.strictEqual(links![0].targetSelectionRange!.start.line, 6);
	});

	test('returns no link for a missing method (graceful)', async () => {
		const links = await definitionAt('press="onMissing"', 'onMissing');
		assert.strictEqual(links, undefined);
	});

	test('returns no link outside a handler value', async () => {
		const links = await definitionAt('text="Save"', 'Save');
		assert.strictEqual(links, undefined);
	});
});
