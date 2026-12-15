#!/usr/bin/env node
import { coverageCommand } from "../lib/commands/coverage.mjs";
import { installCommand } from "../lib/commands/install.mjs";
import { installGlobalCommand } from "../lib/commands/install-global.mjs";

const commands = {
  coverage: coverageCommand,
  install: installCommand,
  "install-global": installGlobalCommand,
};

const [name, ...rest] = process.argv.slice(2);
const command = commands[name];
if (command === undefined) {
  process.stderr.write(`Usage: software-factory <${Object.keys(commands).join("|")}> [options]\n`);
  process.exit(1);
}
process.exitCode = await command(rest);
