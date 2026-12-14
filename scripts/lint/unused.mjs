/*
 * Runs knip. Its parser can reserve one buffer of several gigabytes, and the run fails when the
 * laptop has little free memory. The slower way to parse needs no such buffer.
 */
import { spawnSync } from 'node:child_process';

const result = spawnSync('npx', ['knip'], { shell: true, stdio: 'inherit', env: { ...process.env, KNIP_DISABLE_RAW_TRANSFER: '1' } });
process.exitCode = result.status ?? 1;
