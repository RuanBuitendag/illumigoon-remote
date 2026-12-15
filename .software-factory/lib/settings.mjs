export function mergeHooks(settings, additions) {
  const hooks = { ...settings.hooks };
  for (const [event, entries] of Object.entries(additions)) {
    const existing = [...(hooks[event] ?? [])];
    for (const { matcher, command, timeout } of entries) {
      const present = existing.some((group) => (group.hooks ?? []).some((hook) => hook.command === command));
      if (present) continue;
      const hook = { type: "command", command, ...(timeout ? { timeout } : {}) };
      existing.push(matcher === undefined ? { hooks: [hook] } : { matcher, hooks: [hook] });
    }
    hooks[event] = existing;
  }
  return { ...settings, hooks };
}
