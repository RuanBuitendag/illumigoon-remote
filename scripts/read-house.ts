// Reads the real lights of the house and prints what the API sees. It sends no write.
import { createApi } from '@illumigoon/api';
import { nodePorts } from '@illumigoon/api/node';

const home = process.argv[2];
if (home === undefined) throw new Error('Give a folder for the store');
const api = createApi(await nodePorts(home));
await api.start();
await new Promise((resolve) => setTimeout(resolve, Number(process.argv[3] ?? 9000)));
for (const light of api.fleet.house().lights) {
  const look = light.animation?.type === 'patch' ? `patch "${String(light.animation.params['name'])}"` : light.animation?.type;
  console.log(
    [
      light.id, light.address, light.roomId, light.name, light.isOnline ? 'online' : 'OFFLINE', light.isOn ? 'on' : 'off',
      `level ${light.brightness.toFixed(2)}`, `v${light.firmwareVersion}`, String(look),
      `${light.manifests.length} manifests`, `${light.transitions.length} transitions`, `${light.schedule.length} schedules`,
      light.playsPatches ? 'patches' : 'built-in', `update ${String(light.updateVersion)}`, `lock ${JSON.stringify(light.lock)}`,
    ].join(' | '),
  );
}
api.stop();
