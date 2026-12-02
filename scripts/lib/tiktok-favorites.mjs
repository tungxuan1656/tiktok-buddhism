const favorites = ['Vạn Cương', 'CÕI TỊNH ĐỘ', 'NHẠC THIỀN TĨNH TÂM _ 血櫻草花'];

export function preferredFavorite(code) {
  return favorites[(Number(code.slice(1)) - 1) % favorites.length];
}

export async function selectFavoriteSound(sound) {
  const wait = async get => {
    const deadline = performance.now() + 5500;
    do {
      const result = get();
      if (result) return result;
      await new Promise(resolve => setTimeout(resolve, 80));
    } while (performance.now() < deadline);
    throw Error(`Favorite sound could not be verified: ${sound}`);
  };
  const dialogSelector = '[role="dialog"]';
  const exact = (root, selector, text) => [...root.querySelectorAll(selector)].filter(el => el.offsetWidth && el.innerText.trim() === text);
  const selected = () => !document.querySelector(dialogSelector) && document.body.innerText.split('\n').includes(sound);
  const add = exact(document, 'button', 'Add sound');
  if (!add.length && selected()) return sound;
  if (add.length !== 1) throw Error(`Expected a fresh sound editor or the selected favorite: ${sound}`);
  add[0].click();
  const dialog = await wait(() => document.querySelector(dialogSelector));
  const favorites = await wait(() => {
    const tabs = exact(dialog, '[role="tab"]', 'Favorites');
    return tabs.length === 1 ? tabs[0] : null;
  });
  favorites.click();
  const use = await wait(() => {
    if (favorites.getAttribute('aria-selected') !== 'true') return null;
    const buttons = exact(dialog, 'button', 'Use');
    const matches = buttons.filter(button => {
      if (button.disabled || button.getAttribute('aria-disabled') === 'true') return false;
      for (let row = button.parentElement; row && row !== dialog; row = row.parentElement) {
        if (exact(row, 'button', 'Use').length > 1) break;
        if (row.innerText.split('\n').includes(sound)) return true;
      }
      return false;
    });
    return matches.length === 1 ? matches[0] : null;
  });
  use.click();
  await wait(selected);
  return sound;
}
