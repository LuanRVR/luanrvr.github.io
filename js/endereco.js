/** Rules of the public addresses, shared by the pages, the build and the Worker: Portuguese at the root, English under /en. */

/** Pages that exist only in Portuguese; English pages link to them at the root. */
export const SO_EM_PORTUGUES = ['/ajuda', '/briefing'];
const PREFIXO_EN = /^\/en(?=\/|$)/;

export function idiomaDe(pathname) {
  return PREFIXO_EN.test(pathname) ? 'en' : 'pt';
}

/** The same page in the given language: /freelance and /en/freelance. */
export function caminhoNoIdioma(pathname, lang) {
  // A path starting with // would be read as another site.
  const base = pathname.replace(PREFIXO_EN, '').replace(/^\/{2,}/, '/') || '/';
  if (lang !== 'en' || SO_EM_PORTUGUES.includes(base)) return base;
  return base === '/' ? '/en' : `/en${base}`;
}

/** Points an internal page link to the given language. Files, anchors and other sites stay as they are. */
export function linkNoIdioma(href, lang) {
  const [, caminho, resto] = href.match(/^(\/(?!\/)[^?#]*)(.*)$/) ?? [];
  return !caminho || /\.\w+$/.test(caminho) ? href : caminhoNoIdioma(caminho, lang) + resto;
}

/** Turns old addresses (.html, /index, final slash, ?lang=) into the current one, keeping the rest of the query. */
export function enderecoLimpo(pathname, search = '') {
  const caminho = pathname
    .replace(/\/+$/, '')
    .replace(/\.html$/i, '')
    .replace(/\/index$/i, '');
  const params = new URLSearchParams(search);
  const pedido = params.get('lang');
  const lang = ['pt', 'en'].includes(pedido) ? pedido : idiomaDe(caminho);
  if (params.has('lang')) {
    params.delete('lang');
    const resto = params.toString();
    search = resto && `?${resto}`;
  }
  return caminhoNoIdioma(caminho, lang) + search;
}

/** Remembers the language the visitor chose; only the home page uses it (i18n/index.js). */
export function guardarIdioma(lang) {
  try {
    localStorage.setItem('lang', lang);
  } catch {
    /* storage unavailable: preference just won't persist */
  }
}

/** Old links still open on GitHub Pages: corrects the address bar, and loads the page again only to change language. */
export function limparEndereco() {
  const { pathname, search, hash } = location;
  const limpo = enderecoLimpo(pathname, search);
  if (limpo === pathname + search) return;
  // An old ?lang= link is a choice: without this, the home page could send ?lang=pt back to English.
  if (new URLSearchParams(search).has('lang')) guardarIdioma(idiomaDe(limpo));
  if (idiomaDe(limpo) === idiomaDe(pathname)) history.replaceState(history.state, '', limpo + hash);
  else location.replace(limpo + hash);
}
