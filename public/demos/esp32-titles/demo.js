// Title generator: runs the models from the post in the reader's browser. Nothing is sent anywhere.
// Each model file loads the first time it is picked.
import { TitleEngine as E } from './engine.js';
import { TOK } from './tok.js';

const pause = () => new Promise((done) => setTimeout(done));
// The models in the post's comparison: 10-bit RR / SR (1.06M weights) and the fp32 baselines that fit the same memory.
const list = [
  { id: 'rr', name: 'RR (ours)', file: 'rr.bin', kind: 'q10', d: 168, L: 3, H: 4 },
  { id: 'sr', name: 'SR', file: 'sr.bin', kind: 'q10', d: 168, L: 3, H: 4 },
  { id: 'sgdm', name: 'fp32 SGD+M', file: 'sgdm.bin', kind: 'fp32', d: 80, L: 2, H: 4 },
  { id: 'nsgd', name: 'fp32 NSGD', file: 'nsgd.bin', kind: 'fp32', d: 112, L: 2, H: 4 },
  { id: 'adam', name: 'fp32 Adam', file: 'adam.bin', kind: 'fp32', d: 64, L: 2, H: 4 },
];
const loaded = {};
const weights = (s) => 12 * s.d * s.d * s.L + 256 * s.d;
const millions = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : `${Math.round(n / 1e3)}K`);

function load(spec) {
  loaded[spec.id] ??= fetch(new URL(spec.file, import.meta.url)).then(async (reply) => {
    if (!reply.ok) throw new Error(`HTTP ${reply.status}`);
    return E.unpack(await reply.arrayBuffer(), spec);
  });
  loaded[spec.id].catch(() => delete loaded[spec.id]);
  return loaded[spec.id];
}

function mount(root) {
  root.dataset.ready = '1';
  root.innerHTML = `
    <div class="demo-title" aria-live="polite" data-model="RR (ours)">Adaptive Chain-of-Thought Distillation for Multimodal Reasoning</div>
    <form>
      <input type="text" maxlength="60" placeholder="First words (optional)" aria-label="First words of the title (optional)" autocomplete="off">
      <select class="demo-model" aria-label="Model"></select>
      <button type="submit">Write a title</button>
    </form>
    <div class="demo-note" role="status"></div>
    <ul class="demo-past"></ul>`;
  const [out, form, note, past] = root.children;
  const [start, pick, write] = form.elements;
  for (const spec of list) pick.add(new Option(`${spec.name} · ${millions(weights(spec))}`, spec.id));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const spec = list.find((s) => s.id === pick.value);
    write.disabled = true;
    try {
      if (!(spec.id in loaded)) note.textContent = 'Loading the model…';
      const model = await load(spec);
      note.textContent = '';
      await pause();
      const title = E.write(model, TOK, '2026-08', start.value.trim());
      if (out.textContent) {
        const item = document.createElement('li'), text = document.createElement('span'), who = document.createElement('span');
        text.textContent = out.textContent;
        who.className = 'demo-who';
        who.textContent = out.dataset.model ?? '';
        item.append(text, who);
        past.prepend(item);
        while (past.children.length > 5) past.lastChild.remove();
      }
      out.textContent = title.text;
      out.dataset.model = spec.name;
    } catch (error) {
      note.textContent = `The model did not load (${error.message}). Try again.`;
    }
    write.disabled = false;
  });
}

// Fills every model box on the page that is still empty. The writing desk calls it again after each preview render.
function mountAll() {
  for (const root of document.querySelectorAll('[data-demo$="/esp32-titles"]:not([data-ready])')) mount(root);
}

mountAll();
(globalThis.demoMounts ??= {})['esp32-titles'] = mountAll;
