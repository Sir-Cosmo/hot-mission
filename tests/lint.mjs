#!/usr/bin/env node
// Lints the game script. The files in src/js are pieces of one script that share their names,
// so they are checked joined together, in build order, and each problem is reported at its
// own file and line.
import { ESLint } from 'eslint';
import js from '@eslint/js';
import globals from 'globals';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const files = [
  ...readFileSync(join(SRC, 'index.html'), 'utf8').matchAll(/^<!-- @include(?:-test)? (js\/\S+) -->$/gm),
].map(m => m[1]);
let code = '';
const map = []; // [first line in the joined script, file]
for (const f of files) {
  map.push([code.split('\n').length, f]);
  code += readFileSync(join(SRC, f), 'utf8');
}
const where = line => {
  let at = map[0];
  for (const m of map) if (m[0] <= line) at = m;
  return `src/${at[1]}:${line - at[0] + 1}`;
};

const eslint = new ESLint({
  overrideConfigFile: true,
  overrideConfig: [
    js.configs.recommended,
    {
      languageOptions: { ecmaVersion: 2024, sourceType: 'script', globals: globals.browser },
      rules: { 'no-empty': ['error', { allowEmptyCatch: true }] },
    },
  ],
});
const [result] = await eslint.lintText(`{\n${code}}\n`);
for (const m of result.messages) console.log(`${where(m.line - 1)}  ${m.message}  (${m.ruleId})`);
console.log(result.messages.length ? `${result.messages.length} problem(s)` : `no problems in ${files.length} files`);
process.exit(result.messages.length ? 1 : 0);
