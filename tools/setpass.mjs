// Sets the trip passphrase without it ever appearing on screen or in chat.
//   node tools/setpass.mjs
// Writes it to .trip-passphrase (gitignored), then run: node tools/encrypt.mjs
import { writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const file = join(dirname(fileURLToPath(import.meta.url)), "..", ".trip-passphrase");

function ask(prompt) {
  return new Promise(resolve => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = s => { if (!muted) rl.output.write(s); }; // hide what is typed
    rl.question(prompt, answer => { rl.output.write("\n"); rl.close(); resolve(answer.trim()); });
    muted = true;
  });
}

console.log("Choose a passphrase of five or more random words (at least 20 characters).");
console.log("You will type the same one into the website and the phone app. Nothing you type is shown.\n");
const a = await ask("Passphrase: ");
if (a.length < 20) { console.error("Too short. Use at least 20 characters."); process.exit(1); }
const b = await ask("Again to confirm: ");
if (a !== b) { console.error("They didn't match. Nothing was saved."); process.exit(1); }
writeFileSync(file, a + "\n", { mode: 0o600 });
console.log("Saved to .trip-passphrase (this file is never committed).");
