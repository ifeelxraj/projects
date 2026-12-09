#!/usr/bin/env node
/** Terminal desk: session-only by design. Same grammar and planner as the browser. */
import { createInterface } from 'node:readline';
import { readFile } from 'node:fs/promises';
import { respond } from './public/jarvis-engine.mjs';
import { freshState } from './public/jarvis-state.mjs';

let state = freshState();
function say(command, echo = false) {
  if (echo) console.log(`› ${command}`);
  const result = respond(command, state);
  state = result.state;
  console.log(result.text);
  if (result.kind === 'ask')
    console.log('Open the web desk with local-model mode enabled to ask this question.');
}
const args = process.argv.slice(2);
if (args[0] === '--demo' && args.length === 1) {
  const cmds = (await readFile(new URL('./examples/jarvis-session.txt', import.meta.url), 'utf8'))
    .trim()
    .split('\n');
  for (const command of cmds) say(command, true);
} else if (args.length) {
  if (args.length === 1 && args[0] === '--help')
    console.log(
      'node jarvis-cli.mjs [--demo | "one command"]\nWith no arguments, read one command per line. Type /exit to finish. State is session-only.',
    );
  else say(args.join(' '));
} else {
  const terminal = Boolean(process.stdin.isTTY && process.stdout.isTTY);
  const rl = createInterface({
    input: process.stdin,
    output: terminal ? process.stdout : undefined,
    terminal,
  });
  if (terminal) {
    console.log('JARVIS / Local desk · type help, or /exit');
    rl.setPrompt('› ');
    rl.prompt();
  }
  for await (const line of rl) {
    if (line.trim() === '/exit') {
      rl.close();
      break;
    }
    if (line.trim()) say(line);
    if (terminal) rl.prompt();
  }
}
