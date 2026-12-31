import * as assert from 'assert';
import { findControllerDefinition, findMethodInController } from '../core/methodFinder';

suite('methodFinder.findMethodInController', () => {
	test('classic object-literal function', () => {
		const source = [
			'sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {',
			'  return Controller.extend("my.app.Main", {',
			'    onInit: function () {},',
			'    onSave: function (oEvent) {',
			'      this._save();',
			'    }',
			'  });',
			'});',
		].join('\n');
		const loc = findMethodInController(source, 'onSave');
		assert.ok(loc);
		assert.strictEqual(loc!.line, 3);
		assert.strictEqual(source.split('\n')[loc!.line].slice(loc!.column, loc!.column + 6), 'onSave');
	});

	test('object-literal arrow function', () => {
		const source = 'return Controller.extend("x", {\n  onPress: (oEvent) => {\n  }\n});';
		const loc = findMethodInController(source, 'onPress');
		assert.ok(loc);
		assert.strictEqual(loc!.line, 1);
	});

	test('TypeScript class method with modifiers and return type', () => {
		const source = [
			'export default class Main extends Controller {',
			'  public onSave(oEvent: Event): void {',
			'    console.log(oEvent);',
			'  }',
			'}',
		].join('\n');
		const loc = findMethodInController(source, 'onSave');
		assert.ok(loc);
		assert.strictEqual(loc!.line, 1);
	});

	test('class field arrow function', () => {
		const source = 'class Main {\n  onSave = (oEvent) => {\n  };\n}';
		const loc = findMethodInController(source, 'onSave');
		assert.ok(loc);
		assert.strictEqual(loc!.line, 1);
	});

	test('does not match a call site', () => {
		const source = 'onInit: function () {\n  this.onSave();\n}';
		const loc = findMethodInController(source, 'onSave');
		assert.strictEqual(loc, undefined);
	});

	test('returns undefined for a missing method', () => {
		const source = 'return Controller.extend("x", { onInit: function () {} });';
		assert.strictEqual(findMethodInController(source, 'doesNotExist'), undefined);
	});
});

suite('methodFinder.findControllerDefinition', () => {
	test('finds the Controller.extend(...) call in JavaScript', () => {
		const source = [
			'sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {',
			'  return Controller.extend("my.app.controller.Main", {',
			'    onInit: function () {}',
			'  });',
			'});',
		].join('\n');
		const target = findControllerDefinition(source, 'my.app.controller.Main');
		assert.strictEqual(target.line, 1);
		assert.strictEqual(source.split('\n')[1].slice(target.column, target.column + target.length), 'my.app.controller.Main');
	});

	test('finds the class declaration in TypeScript', () => {
		const source = [
			'import Controller from "sap/ui/core/mvc/Controller";',
			'export default class Main extends Controller {',
			'  public onInit(): void {}',
			'}',
		].join('\n');
		const target = findControllerDefinition(source, 'my.app.controller.Main');
		assert.strictEqual(target.line, 1);
		assert.strictEqual(source.split('\n')[1].slice(target.column, target.column + target.length), 'Main');
	});

	test('falls back to the top of the file', () => {
		const target = findControllerDefinition('// nothing recognisable here\n', 'my.app.controller.Main');
		assert.deepStrictEqual(target, { line: 0, column: 0, length: 0 });
	});
});
