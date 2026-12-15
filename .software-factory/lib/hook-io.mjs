import { readFileSync } from "node:fs";

export function readHookInput() {
  const raw = readFileSync(0, "utf8");
  return raw.trim() === "" ? {} : JSON.parse(raw);
}

export function block(message) {
  process.stderr.write(`${message}\n`);
  process.exit(2);
}

export function allow() {
  process.exit(0);
}
