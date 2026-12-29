const { spawn } = require('node:child_process');
const { stat } = require('node:fs/promises');
const path = require('node:path');

async function launchExecutable(executable, args = []) {
  if (!path.isAbsolute(executable)) throw new Error('An absolute executable path is required.');
  if (process.platform === 'win32' && path.extname(executable).toLowerCase() !== '.exe') {
    throw new Error('Select a Windows .exe executable.');
  }
  if (!(await stat(executable)).isFile()) throw new Error('Executable not found.');
  return new Promise((resolve, reject) => {
    const child = spawn(executable, args, {
      cwd: path.dirname(executable), detached: true,
      stdio: 'ignore', shell: false, windowsHide: false
    });
    child.once('error', reject);
    child.once('spawn', () => { child.unref(); resolve(); });
  });
}
module.exports = { launchExecutable };
