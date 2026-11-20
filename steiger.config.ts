import fsd from "@feature-sliced/steiger-plugin";
import { defineConfig } from "steiger";

export default defineConfig([
  ...fsd.configs.recommended,
  {
    rules: {
      // "This slice has only one reference, consider merging it": true of
      // every slice in a young app, where each feature has one user so far.
      // They are kept apart on purpose, as the pattern new modules follow.
      // Turn it back on once modules start sharing features.
      "fsd/insignificant-slice": "off",
    },
  },
]);
