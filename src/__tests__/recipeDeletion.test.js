import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { jest } from '@jest/globals';

test('refreshes the catalog and closes the detail after deleting the last recipe', async () => {
  const recipe = {
    name: 'Langoše',
    ingredients: ['Mouka'],
    instructions: ['Zamíchat'],
    tags: [],
    metadata: { id: 'langose', sha: 'a'.repeat(40), favorite: true },
  };
  const asset = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
  document.documentElement.innerHTML = asset('index.html');
  document.querySelector('meta[name="kuchtik-host"]').content = 'authenticated-worker';
  Object.assign(window.location, {
    href: document.URL,
    origin: new URL(document.URL).origin,
    toString() { return this.href; },
  });
  window.bootstrap = {
    Modal: class {
      constructor(element) { this.element = element; }
      show() { this.element.classList.add('show'); }
      hide() { this.element.dispatchEvent(new window.Event('hidden.bs.modal')); }
    },
  };
  window.confirm = jest.fn().mockReturnValue(true);

  let recipes = [recipe];
  let catalogReads = 0;
  let finishOlderRead;
  fetch.mockImplementation(async (path, options) => {
    if (path === '/admin/api/catalog') {
      const snapshot = recipes;
      const response = { ok: true, json: async () => snapshot };
      if (++catalogReads === 2) {
        return new Promise(resolve => { finishOlderRead = () => resolve(response); });
      }
      return response;
    }
    if (path === '/admin/api/recipes/langose.json' && options.method === 'DELETE') {
      recipes = [];
      return { ok: true, json: async () => ({ filename: 'langose.json', revision: null }) };
    }
    const body = asset(path);
    return { ok: true, text: async () => body, json: async () => JSON.parse(body) };
  });

  const settle = () => new Promise(resolve => setTimeout(resolve, 0));
  await import('../main.js');
  await settle();
  expect(catalogReads).toBe(1);

  const olderRefresh = window.recipeUI.refreshRecipeList();
  document.querySelector('#recipe-title-langose button').click();
  await settle();
  document.getElementById('fullscreenDeleteBtn').click();
  await settle();

  expect(fetch).toHaveBeenCalledWith('/admin/api/recipes/langose.json', expect.objectContaining({
    method: 'DELETE',
    body: JSON.stringify({ revision: recipe.metadata.sha }),
  }));
  expect(catalogReads).toBe(3);
  expect(document.getElementById('fullscreenRecipeModal')).toBeNull();
  expect(document.querySelectorAll('#recipeList .recipe-card')).toHaveLength(0);

  finishOlderRead();
  await olderRefresh;
  expect(document.querySelectorAll('#recipeList .recipe-card')).toHaveLength(0);
});
