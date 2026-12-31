// Pure helpers for mapping a SAPUI5 XML view/fragment onto its controller
// module. Uses only Node's `path` (no `vscode`, no filesystem access) so the
// resolution strategy can be unit-tested. The extension layer is responsible
// for actually probing the returned candidate paths on disk.

import * as path from 'path';

const CONTROLLER_EXTENSIONS = ['.ts', '.js'] as const;

// Matches the `controllerName` attribute on a view's root `<mvc:View>` element.
const CONTROLLER_NAME_RE = /\bcontrollerName\s*=\s*("([^"]*)"|'([^']*)')/;
// Global variant used to locate the attribute value under a cursor offset.
const CONTROLLER_NAME_RE_G = /\bcontrollerName\s*=\s*("([^"]*)"|'([^']*)')/g;

/**
 * Extract the fully-qualified `controllerName` (e.g. `my.app.controller.Main`)
 * from XML view source, or `undefined` when absent (fragments have none).
 */
export function extractControllerName(xml: string): string | undefined {
	const match = CONTROLLER_NAME_RE.exec(xml);
	if (!match) {
		return undefined;
	}
	const value = (match[2] ?? match[3] ?? '').trim();
	return value.length > 0 ? value : undefined;
}

/** A `controllerName` attribute value located at a given text offset. */
export interface ControllerNameMatch {
	controllerName: string;
	/** Offset of the first character inside the quotes. */
	valueStart: number;
	/** Offset just past the last character inside the quotes. */
	valueEnd: number;
}

/**
 * When `offset` falls inside a `controllerName="..."` value, return the value
 * together with the span of the *whole* value, so the entire name (not just the
 * segment under the cursor) can be turned into a single hyperlink.
 */
export function findControllerNameAtOffset(text: string, offset: number): ControllerNameMatch | undefined {
	CONTROLLER_NAME_RE_G.lastIndex = 0;
	let match: RegExpExecArray | null;
	while ((match = CONTROLLER_NAME_RE_G.exec(text)) !== null) {
		const raw = match[1];
		const inner = raw.slice(1, -1);
		const valueStart = match.index + match[0].length - raw.length + 1;
		const valueEnd = valueStart + inner.length;
		if (offset >= valueStart && offset <= valueEnd) {
			const trimmed = inner.trim();
			return trimmed.length > 0 ? { controllerName: trimmed, valueStart, valueEnd } : undefined;
		}
	}
	return undefined;
}

/** The final dot-separated segment of a controller name (the file base name). */
export function controllerBaseName(controllerName: string): string {
	const segments = controllerName.split('.');
	return segments[segments.length - 1];
}

/**
 * Build an ordered, de-duplicated list of absolute filesystem paths that could
 * hold the controller for the given view. Candidates are ordered from most to
 * least specific so the first one that exists on disk is the best match.
 *
 * The strategy walks the ancestor directories of the view and, for every
 * trailing sub-path of the controller name, joins the two. This naturally finds
 * layouts such as `webapp/view/Main.view.xml` -> `webapp/controller/Main.controller.js`
 * as well as controllers co-located with the view.
 */
export function buildCandidatePaths(viewFsPath: string, controllerName: string | undefined): string[] {
	const viewDir = path.dirname(viewFsPath);
	const ancestors = collectAncestors(viewDir, 10);
	const candidates: string[] = [];

	const push = (dir: string, suffix: string) => {
		for (const ext of CONTROLLER_EXTENSIONS) {
			candidates.push(path.join(dir, `${suffix}.controller${ext}`));
		}
	};

	if (controllerName) {
		const segments = controllerName.split('.');
		// Longer (more specific) name suffixes first, then nearer ancestors.
		for (let take = segments.length; take >= 1; take--) {
			const suffix = segments.slice(segments.length - take).join(path.sep);
			for (const dir of ancestors) {
				push(dir, suffix);
			}
		}
	} else {
		// Fragments have no controllerName; fall back to the file's own base name
		// (e.g. `Main.fragment.xml` -> `Main`) across the ancestor directories.
		const base = path.basename(viewFsPath).replace(/\.(view|fragment)\.xml$/i, '');
		for (const dir of ancestors) {
			push(dir, base);
		}
	}

	return [...new Set(candidates)];
}

function collectAncestors(dir: string, maxLevels: number): string[] {
	const result: string[] = [];
	let current = dir;
	for (let i = 0; i < maxLevels; i++) {
		result.push(current);
		const parent = path.dirname(current);
		if (parent === current) {
			break;
		}
		current = parent;
	}
	return result;
}

/**
 * The controller name expressed as a path suffix (dots -> separators), used to
 * rank glob results. e.g. `my.app.controller.Main` -> `controller/Main`
 * (only the trailing folder + base, which is the part shared with the fs path).
 */
export function controllerNameTail(controllerName: string): string {
	const segments = controllerName.split('.');
	return segments.slice(Math.max(0, segments.length - 2)).join('/');
}
