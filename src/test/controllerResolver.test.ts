import * as assert from 'assert';
import * as path from 'path';
import {
	buildCandidatePaths,
	controllerBaseName,
	controllerNameTail,
	extractControllerName,
	findControllerNameAtOffset,
} from '../core/controllerResolver';

suite('controllerResolver', () => {
	test('extractControllerName reads the root attribute', () => {
		const xml = '<mvc:View controllerName="my.app.controller.Main" xmlns:mvc="sap.ui.core.mvc"/>';
		assert.strictEqual(extractControllerName(xml), 'my.app.controller.Main');
	});

	test('extractControllerName returns undefined for a fragment', () => {
		const xml = '<core:FragmentDefinition xmlns:core="sap.ui.core"/>';
		assert.strictEqual(extractControllerName(xml), undefined);
	});

	test('controllerBaseName / controllerNameTail', () => {
		assert.strictEqual(controllerBaseName('my.app.controller.Main'), 'Main');
		assert.strictEqual(controllerNameTail('my.app.controller.Main'), 'controller/Main');
	});

	test('candidate paths cover the sibling controller-folder layout', () => {
		const viewPath = path.join('C:', 'proj', 'webapp', 'view', 'Main.view.xml');
		const candidates = buildCandidatePaths(viewPath, 'my.app.controller.Main');

		const sibling = path.join('C:', 'proj', 'webapp', 'controller', 'Main.controller.js');
		const siblingTs = path.join('C:', 'proj', 'webapp', 'controller', 'Main.controller.ts');
		assert.ok(candidates.includes(sibling), `expected ${sibling} in candidates`);
		assert.ok(candidates.includes(siblingTs), `expected ${siblingTs} in candidates`);
	});

	test('candidate paths cover the co-located layout', () => {
		const viewPath = path.join('C:', 'proj', 'webapp', 'Main.view.xml');
		const candidates = buildCandidatePaths(viewPath, 'my.app.Main');
		const coLocated = path.join('C:', 'proj', 'webapp', 'Main.controller.ts');
		assert.ok(candidates.includes(coLocated), `expected ${coLocated} in candidates`);
	});

	test('fragments fall back to the file base name', () => {
		const fragPath = path.join('C:', 'proj', 'webapp', 'view', 'MyDialog.fragment.xml');
		const candidates = buildCandidatePaths(fragPath, undefined);
		const coLocated = path.join('C:', 'proj', 'webapp', 'view', 'MyDialog.controller.js');
		assert.ok(candidates.includes(coLocated));
	});

	suite('findControllerNameAtOffset', () => {
		const xml = '<mvc:View controllerName="ui5.jump.sample.controller.Main" xmlns:mvc="sap.ui.core.mvc"/>';

		test('matches when the cursor is on any segment and spans the whole value', () => {
			// Cursor on the "controller" segment, not the final "Main".
			const offset = xml.indexOf('controller.Main');
			const match = findControllerNameAtOffset(xml, offset);
			assert.ok(match);
			assert.strictEqual(match!.controllerName, 'ui5.jump.sample.controller.Main');
			assert.strictEqual(xml.slice(match!.valueStart, match!.valueEnd), 'ui5.jump.sample.controller.Main');
		});

		test('matches on the final segment too', () => {
			const offset = xml.lastIndexOf('Main');
			const match = findControllerNameAtOffset(xml, offset);
			assert.ok(match);
			assert.strictEqual(match!.controllerName, 'ui5.jump.sample.controller.Main');
		});

		test('returns undefined outside the controllerName value', () => {
			const offset = xml.indexOf('sap.ui.core.mvc');
			assert.strictEqual(findControllerNameAtOffset(xml, offset), undefined);
		});
	});
});
