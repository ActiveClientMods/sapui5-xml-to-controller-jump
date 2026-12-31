# Change Log

All notable changes to the "sapui5-xml-to-controller-jump" extension are documented in
this file. This project adheres to [Keep a Changelog](http://keepachangelog.com/).

## [1.0.0] - 2026-07-18

### Added

- Ctrl/Cmd-click (and `F12` "Go to Definition") navigation from event-handler references
  in SAPUI5 XML views and fragments to the implementing controller method, via a
  `vscode.DefinitionProvider`.
- Ctrl/Cmd-click navigation from a view's `controllerName` attribute to the controller
  class definition; the whole attribute value is underlined as a single link, so any
  segment can be hovered or clicked.
- Controller resolution from the view's `controllerName` attribute, supporting both the
  `view/` ↔ `controller/` sibling-folder layout and co-located controllers, with a
  workspace glob fallback.
- Method lookup for JavaScript and TypeScript controllers: object-literal function/arrow
  handlers, ES-class / shorthand methods, and class-field arrow functions.
- Handling of bare (`onSave`), leading-dot (`.onSave`) and parameterised
  (`onSave($event)`) handler values.
- Unit tests (handler parsing, method finding, controller resolution) and VS Code
  integration tests covering end-to-end navigation.
- GitHub Actions CI pipeline (type-check, lint, `bun audit`, headless tests) running on
  Bun.
- A runnable `sample/` SAPUI5 app (JavaScript and TypeScript controllers) to try the
  extension by hand.
