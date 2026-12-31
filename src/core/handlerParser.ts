// Pure parsing helpers for locating SAPUI5 event-handler references inside an
// XML view/fragment. Kept free of the `vscode` API so it can be unit-tested in
// isolation.

/**
 * A recognised event-handler reference found at a given text offset.
 */
export interface HandlerMatch {
	/** The bare method name, with any leading dot and argument list stripped. */
	methodName: string;
	/** Absolute character offset (into the document text) where the name starts. */
	nameStart: number;
	/** Absolute character offset where the name ends (exclusive). */
	nameEnd: number;
}

// Matches any `attribute="value"` or `attribute='value'` pair. The attribute
// name may be namespaced (e.g. `core:require`) which we simply ignore.
const ATTRIBUTE_RE = /([A-Za-z_:][\w.:-]*)\s*=\s*("([^"]*)"|'([^']*)')/g;

// A value counts as an event-handler reference when it is a single (optionally
// dot-prefixed) identifier, optionally followed by a parameter list. This
// deliberately excludes data bindings (`{...}`), literal text with spaces and
// enum values that contain no method-style call syntax will simply fail to
// resolve later.
const HANDLER_VALUE_RE = /^\s*\.?[A-Za-z_$][\w$]*\s*(\([^)]*\))?\s*$/;

/**
 * Given the full document text and a character offset, return the event-handler
 * reference whose attribute value contains that offset, or `undefined` when the
 * offset is not inside a handler-shaped attribute value.
 */
export function findHandlerAtOffset(text: string, offset: number): HandlerMatch | undefined {
	ATTRIBUTE_RE.lastIndex = 0;
	let match: RegExpExecArray | null;
	while ((match = ATTRIBUTE_RE.exec(text)) !== null) {
		const rawValue = match[2];
		const isDoubleQuoted = rawValue.startsWith('"');
		const inner = isDoubleQuoted ? match[3] : match[4];
		// Offset of the first character inside the quotes.
		const innerStart = match.index + match[0].length - rawValue.length + 1;
		const innerEnd = innerStart + inner.length;

		if (offset < innerStart || offset > innerEnd) {
			continue;
		}
		if (!HANDLER_VALUE_RE.test(inner)) {
			return undefined;
		}
		return toHandlerMatch(inner, innerStart);
	}
	return undefined;
}

function toHandlerMatch(value: string, innerStart: number): HandlerMatch {
	const leadingWs = value.length - value.trimStart().length;
	const core = value.trim();
	const dotOffset = core.startsWith('.') ? 1 : 0;
	// Everything up to the first `(` (if present) is the method name.
	const parenIndex = core.indexOf('(', dotOffset);
	const nameOnly = (parenIndex === -1 ? core.slice(dotOffset) : core.slice(dotOffset, parenIndex)).trim();
	const nameStart = innerStart + leadingWs + dotOffset;
	return {
		methodName: nameOnly,
		nameStart,
		nameEnd: nameStart + nameOnly.length,
	};
}
