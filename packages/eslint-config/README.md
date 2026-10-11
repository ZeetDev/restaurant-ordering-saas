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
