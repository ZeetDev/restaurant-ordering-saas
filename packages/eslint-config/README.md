# `@workspace/eslint-config`

Shared ESLint 10 flat configurations for the workspace.

## Presets

- `@workspace/eslint-config/base`: platform-neutral JavaScript and TypeScript.
- `@workspace/eslint-config/node`: Node.js services, workers, and scripts.
- `@workspace/eslint-config/react`: platform-neutral React, including React
  Hooks rules. Use this as the starting point for a future React Native app.
- `@workspace/eslint-config/react-internal`: browser React libraries such as
  `@workspace/ui`.
- `@workspace/eslint-config/next-js`: Next.js applications with Core Web
  Vitals rules.
- `@workspace/eslint-config/tailwind`: Tailwind CSS v4 correctness rules using
  the shared UI stylesheet. It is already included by the Next.js and browser
  React presets.

The base preset removes unused imports, reports unused variables, and sorts
imports and exports. Tailwind class formatting remains owned by Prettier;
ESLint checks Tailwind correctness and duplicate classes without competing
with Prettier's class sorter.

Each workspace owns a small `eslint.config.js` and exports the appropriate
preset. For example, a future backend package can use:

```js
import { nodeConfig } from "@workspace/eslint-config/node";

export default nodeConfig;
```

A future React Native app should start with the `react` preset and add the
rules recommended by the selected React Native/Expo version at that time. It
should not use `react-internal`, because that preset intentionally exposes
browser globals.
