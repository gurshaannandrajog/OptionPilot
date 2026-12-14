/** User Timing is enabled only by the disposable browser verification profile. */
export function workspaceDiagnostics() {
  return Reflect.get(globalThis, 'optionPilotWorkspaceDiagnostics') === true;
}

export function workspaceMark(name: string) {
  if (workspaceDiagnostics()) performance.mark('optionpilot:' + name);
}
