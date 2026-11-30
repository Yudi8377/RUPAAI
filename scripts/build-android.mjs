import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const androidRoot = resolve(projectRoot, 'android');
const isWindows = process.platform === 'win32';
const shell = isWindows;

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', shell });
  if (result.error) {
    console.error(`Could not run ${command}: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const npm = isWindows ? 'npm.cmd' : 'npm';
const npx = isWindows ? 'npx.cmd' : 'npx';
const gradle = isWindows ? 'gradlew.bat' : './gradlew';

run(npm, ['run', 'build'], projectRoot);
run(npx, ['cap', 'sync', 'android'], projectRoot);
run(gradle, ['--no-daemon', 'assembleDebug'], androidRoot);

console.log(`Debug APK: ${resolve(androidRoot, 'app/build/outputs/apk/debug/app-debug.apk')}`);
