# Sample SAPUI5 app

A minimal app you can use to try the **XML to Controller Jump** extension by hand.

```text
sample/webapp/
├─ view/
│  ├─ Main.view.xml       -> controller/Main.controller.js   (JavaScript)
│  └─ Detail.view.xml     -> controller/Detail.controller.ts (TypeScript)
└─ controller/
   ├─ Main.controller.js
   └─ Detail.controller.ts
```

## Try it

1. Launch the Extension Development Host (press `F5` in the extension project).
2. In that window, open this `sample/` folder.
3. Open [webapp/view/Main.view.xml](webapp/view/Main.view.xml).
4. Hold `Ctrl` (Windows/Linux) or `Cmd` (macOS) and hover over a handler value such as
   `press="onSayHello"`, `press=".onOpenDialog"` or `search="onSearch($event)"` — the
   name turns into a hyperlink.
5. Click it (or press `F12`) to jump to the method in `Main.controller.js`.

You can also Ctrl/Cmd-click the view's `controllerName` value
(`ui5.jump.sample.controller.Main`) — the whole name is one link and jumps to the
controller's class definition, no matter which segment you hover.

The same works for [webapp/view/Detail.view.xml](webapp/view/Detail.view.xml), which
resolves into the TypeScript controller `Detail.controller.ts`.

> The `Detail.controller.ts` imports are illustrative UI5 module paths; the file is only
> here as navigation-target sample content and is intentionally excluded from the
> extension's own TypeScript build.
