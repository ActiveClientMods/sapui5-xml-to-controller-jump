import * as assert from 'assert';
import { findHandlerAtOffset } from '../core/handlerParser';

suite('handlerParser.findHandlerAtOffset', () => {
	const xml = `<mvc:View controllerName="my.app.Main" xmlns:mvc="sap.ui.core.mvc">
	<Button press="onSave" text="Save Document"/>
	<Button press=".onCancel" type="Emphasized"/>
	<Input liveChange="onLiveChange($event)"/>
</mvc:View>`;

	test('finds a plain handler name', () => {
		const offset = xml.indexOf('onSave');
		const match = findHandlerAtOffset(xml, offset + 2);
		assert.ok(match, 'expected a match inside press="onSave"');
		assert.strictEqual(match!.methodName, 'onSave');
		assert.strictEqual(xml.slice(match!.nameStart, match!.nameEnd), 'onSave');
	});

	test('strips a leading dot', () => {
		const offset = xml.indexOf('.onCancel') + 3;
		const match = findHandlerAtOffset(xml, offset);
		assert.ok(match);
		assert.strictEqual(match!.methodName, 'onCancel');
		// The reported name range must exclude the leading dot.
		assert.strictEqual(xml.slice(match!.nameStart, match!.nameEnd), 'onCancel');
	});

	test('strips a parameter list', () => {
		const offset = xml.indexOf('onLiveChange') + 2;
		const match = findHandlerAtOffset(xml, offset);
		assert.ok(match);
		assert.strictEqual(match!.methodName, 'onLiveChange');
	});

	test('ignores non-handler attribute values (text with spaces)', () => {
		const offset = xml.indexOf('Save Document') + 2;
		assert.strictEqual(findHandlerAtOffset(xml, offset), undefined);
	});

	test('ignores offsets outside any attribute value', () => {
		const offset = xml.indexOf('<Button');
		assert.strictEqual(findHandlerAtOffset(xml, offset), undefined);
	});

	test('treats enum-like values as handler-shaped (resolution filters them later)', () => {
		// `type="Emphasized"` is a bare identifier so it is shape-valid here; the
		// controller lookup is what ultimately rejects it (no such method).
		const offset = xml.indexOf('Emphasized') + 2;
		const match = findHandlerAtOffset(xml, offset);
		assert.ok(match);
		assert.strictEqual(match!.methodName, 'Emphasized');
	});
});
