// Runs Vite or Vitest: `node scripts/run.mjs vite build`, `node scripts/run.mjs vitest run`.
// The npm scripts go through here instead of calling `vite` / `vitest` directly.
//
// On Windows a working directory with a lower-case drive letter ("c:\...",
// which is what VS Code hands its terminals) makes these tools see one file
// under two names, "c:/..." and "C:/...", and load it twice:
//   - Vite bundles React twice, and the page dies with "Invalid hook call".
//   - Vitest loads its runner twice, and every test file fails with "Vitest
//     failed to find the current suite" (https://github.com/vitest-dev/vitest/issues/5251).
// Upper-casing the drive letter before the tool loads avoids both. Elsewhere
// this changes nothing.
import { pathToFileURL } from "node:url";

const BINS = {
  vite: "node_modules/vite/bin/vite.js",
  vitest: "node_modules/vitest/vitest.mjs",
};

const [tool, ...args] = process.argv.slice(2);
const bin = BINS[tool];
if (!bin) {
  console.error(`usage: node scripts/run.mjs <${Object.keys(BINS).join("|")}> [args...]`);
  process.exit(1);
}

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase());
process.chdir(cwd);
// The tool reads its own arguments from process.argv, after the script path.
process.argv = [process.argv[0], `${cwd}/${bin}`, ...args];
await import(pathToFileURL(`${cwd}/${bin}`).href);
