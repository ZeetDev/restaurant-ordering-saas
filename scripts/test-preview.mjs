import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const requested = process.argv.slice(2);
const files = requested.length
  ? requested
  : ["apps/web/lib", "packages/ui/src/lib"].flatMap((directory) =>
      readdirSync(path.join(root, directory))
        .filter((file) => file.endsWith(".test.mjs"))
        .map((file) => path.join(directory, file)),
    );
// Existing fixtures are tested in an explicitly isolated preview process. This
// never changes a deployment's mode or enables demo operations in a live build.
const result = spawnSync(
  process.execPath,
  ["--import", "./apps/web/lib/test-support/register-web-aliases.mjs", "--test", ...files],
  {
    cwd: root,
    env: { ...process.env, NEXT_PUBLIC_APP_MODE: "preview" },
    stdio: "inherit",
  },
);
if (result.error) {
  process.stderr.write("Unable to start the test process. Check the installed Node version.\n");
  process.exitCode = 1;
} else process.exitCode = result.status ?? 1;
