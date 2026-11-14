/* global document */
const forbiddenGlobals = ['process', 'require', 'module', 'Buffer', 'ipcRenderer'];

if (forbiddenGlobals.some((name) => name in globalThis)) {
  throw new Error('The renderer must not have direct Node.js or Electron access.');
}

const status = document.querySelector('#runtime-status');
if (status) status.textContent = 'Isolated renderer ready.';
