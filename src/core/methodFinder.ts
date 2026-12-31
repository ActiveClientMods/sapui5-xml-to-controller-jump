// Pure helper for locating a controller method definition within controller
// source code (JavaScript or TypeScript). Free of the `vscode` API so it can be
// unit-tested in isolation.

export interface MethodLocation {
	/** Zero-based line index of the method definition. */
	line: number;
	/** Zero-based column of the first character of the method name. */
	column: number;
}

/** A definition target with an explicit token length for range highlighting. */
export interface DefinitionTarget {
	line: number;
	column: number;
	/** Length of the token to highlight at the target (0 for the file top). */
	length: number;
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Build the set of line patterns that indicate a method definition for the
 * given name. Supports the common SAPUI5 controller styles:
 *   - object-literal function:     `onSave: function (oEvent) {`
 *   - object-literal arrow:        `onSave: (oEvent) => {`
 *   - class / shorthand method:    `onSave(oEvent) {` / `public onSave(): void {`
 *   - class field arrow function:  `onSave = (oEvent) => {`
 * Every pattern is anchored to the start of the (trimmed) line, which prevents
 * matching call sites such as `this.onSave();`.
 */
function buildPatterns(methodName: string): RegExp[] {
	const name = escapeRegExp(methodName);
	const modifiers = '(?:public\\s+|private\\s+|protected\\s+|static\\s+|readonly\\s+|async\\s+|get\\s+|set\\s+)*';
	return [
		// name: function / name: async function   (optional quoted key)
		new RegExp(`^(['"]?)${name}\\1\\s*:\\s*(?:async\\s+)?function\\b`),
		// name: (args) => / name: async (args) =>
		new RegExp(`^(['"]?)${name}\\1\\s*:\\s*(?:async\\s+)?(?:\\([^)]*\\)|[A-Za-z0-9_$]+)\\s*=>`),
		// [modifiers] name = (args) => / name = async ... =>
		new RegExp(`^${modifiers}${name}\\s*=\\s*(?:async\\s+)?(?:\\([^)]*\\)|[A-Za-z0-9_$]+)\\s*=>`),
		// [modifiers] name(args) {  or  name(args): ReturnType {   (requires a brace so calls are excluded)
		new RegExp(`^${modifiers}${name}\\s*\\([^)]*\\)\\s*(?::[^={]+)?\\{`),
	];
}

/**
 * Locate the first definition of `methodName` in the controller `source`.
 * Returns `undefined` when the method cannot be found.
 */
export function findMethodInController(source: string, methodName: string): MethodLocation | undefined {
	if (!methodName) {
		return undefined;
	}
	const patterns = buildPatterns(methodName);
	const lines = source.split(/\r?\n/);

	for (let line = 0; line < lines.length; line++) {
		const trimmed = lines[line].trimStart();
		if (!trimmed.includes(methodName)) {
			continue;
		}
		if (patterns.some((pattern) => pattern.test(trimmed))) {
			const leadingWs = lines[line].length - trimmed.length;
			const column = lines[line].indexOf(methodName, leadingWs);
			return { line, column: column === -1 ? leadingWs : column };
		}
	}
	return undefined;
}

/**
 * Locate where a controller *class* is defined, so a click on the view's
 * `controllerName` can land on it. Recognises the classic
 * `Controller.extend("<name>", { ... })` call (JavaScript) and the
 * `class <Name> extends ...` declaration (TypeScript / ES classes). Always
 * returns a target — falling back to the top of the file — so the reference
 * reliably opens the controller even when the exact line cannot be pinned.
 */
export function findControllerDefinition(source: string, controllerName: string): DefinitionTarget {
	const lines = source.split(/\r?\n/);

	// JavaScript: `.extend("my.app.controller.Main"` (single or double quotes).
	const extendRe = new RegExp(`\\.extend\\s*\\(\\s*['"]${escapeRegExp(controllerName)}['"]`);
	for (let line = 0; line < lines.length; line++) {
		if (extendRe.test(lines[line])) {
			const column = lines[line].indexOf(controllerName);
			return column === -1
				? { line, column: 0, length: 0 }
				: { line, column, length: controllerName.length };
		}
	}

	// TypeScript / ES class: `class Main extends Controller`.
	const classRe = /\bclass\s+([A-Za-z0-9_$]+)/;
	for (let line = 0; line < lines.length; line++) {
		const match = classRe.exec(lines[line]);
		if (match) {
			const column = lines[line].indexOf(match[1]);
			return { line, column: column === -1 ? 0 : column, length: match[1].length };
		}
	}

	return { line: 0, column: 0, length: 0 };
}
