/*
 * Runs every lint check, shows each failure, and ends with `lint passed` or the names of the
 * checks that failed. A check reports only: none of them rewrites a file.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts;
const only = process.argv.slice(2);
const checks = Object.keys(scripts).filter((name) => name.startsWith('lint:') && (only.length === 0 || only.includes(name.slice(5))));

const failed = [];
for (const check of checks) {
  const started = Date.now();
  const result = spawnSync('npm', ['run', '--silent', check], { shell: true, encoding: 'utf8' });
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  if (result.status === 0) {
    console.log(`ok    ${check} (${seconds} s)`);
    continue;
  }
  failed.push(check);
  console.log(`FAIL  ${check} (${seconds} s)\n${result.stdout}${result.stderr}`);
}

console.log(failed.length === 0 ? `lint passed (${checks.length} checks)` : `lint failed: ${failed.join(', ')}`);
process.exitCode = failed.length === 0 ? 0 : 1;
