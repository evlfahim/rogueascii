// Terminal input loop adapter. Reads raw keypresses and drives the game.
import readline from 'node:readline';
import { handleKey, inventoryLines } from './input.js';
import { renderFrame } from './render.js';
import { deathScreen, victoryScreen } from './summary.js';

export function runLoop(game, { out = process.stdout, input = process.stdin } = {}) {
  return new Promise((resolve) => {
    const ui = { view: 'game' };
    const draw = () => {
      out.write('\x1b[2J\x1b[H');
      if (game.over) {
        out.write(game.winner === 'player' ? victoryScreen(game) : deathScreen(game));
      } else if (ui.view === 'inventory') {
        out.write(renderFrame(game) + '\n\n' + inventoryLines(game).join('\n'));
      } else {
        out.write(renderFrame(game));
      }
      out.write('\n[arrows/WASD move] [space wait] [I inventory] [E editor] [R restart] [Q quit]\n');
    };

    const wasRaw = input.isRaw;
    if (input.setRawMode) input.setRawMode(true);
    input.resume();
    input.setEncoding('utf8');

    const onData = (chunk) => {
      const key = chunk.toString();
      const res = handleKey(game, key, ui);
      if (res.game !== game) game = res.game;
      ui.view = res.view;
      if (res.editor) {
        // Editor handled by CLI; quit loop and let caller take over.
        cleanup();
        resolve({ game, editor: true });
        return;
      }
      if (res.quit) {
        cleanup();
        resolve({ game, quit: true });
        return;
      }
      draw();
    };

    const cleanup = () => {
      input.removeListener('data', onData);
      if (input.setRawMode) input.setRawMode(wasRaw ?? false);
      input.pause();
    };

    input.on('data', onData);
    draw();
  });
}
