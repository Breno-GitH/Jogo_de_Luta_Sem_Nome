import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const commands = JSON.parse(readFileSync('package.json', 'utf8')).scripts.test.split(' && ').slice(1).slice(Number(process.argv[2] ?? 0));
const failures = [];
for (const command of commands) {
  const [node, ...args] = command.split(' ');
  if (node !== 'node') throw new Error('Unexpected art command');
  console.log(command);
  const result = spawnSync(process.execPath, args, { stdio: 'inherit', windowsHide: true });
  if (result.status !== 0) failures.push(command);
}
console.log(JSON.stringify({suites:commands.length, failures}));
process.exitCode = failures.length ? 1 : 0;
