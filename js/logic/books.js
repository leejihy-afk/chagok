// Google Books search (no API key) → simplified results.
(function (C) {
  const booksSearchURL = (q, key) => 'https://www.googleapis.com/books/v1/volumes?q=' + encodeURIComponent(q) + '&maxResults=12&printType=books' + (key ? '&key=' + encodeURIComponent(key) : '');
  function parseBooksResponse(json) {
    if (!json || !Array.isArray(json.items)) return [];
    return json.items.map(it => {
      const v = it.volumeInfo || {};
      const img = (v.imageLinks && (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail)) || '';
      return { title: v.title || '', author: (v.authors || []).join(', '), pages: v.pageCount || 0, cover: img.replace(/^http:\/\//, 'https://') };
    }).filter(b => b.title);
  }
  // Fallback source (no key): Open Library.
  const openLibraryURL = q => 'https://openlibrary.org/search.json?q=' + encodeURIComponent(q) + '&limit=12&fields=title,author_name,number_of_pages_median,cover_i';
  function parseOpenLibrary(json) {
    if (!json || !Array.isArray(json.docs)) return [];
    return json.docs.map(d => ({ title: d.title || '', author: (d.author_name || []).join(', '), pages: d.number_of_pages_median || 0, cover: d.cover_i ? 'https://covers.openlibrary.org/b/id/' + d.cover_i + '-M.jpg' : '' })).filter(b => b.title);
  }
  async function tryFetch(url, parse) {
    try { const res = await fetch(url); if (!res.ok) return null; return parse(await res.json()); } catch (e) { return null; }
  }
  // Google Books first (best Korean coverage); Open Library when Google fails or finds nothing.
  async function searchBooks(q, key) {
    const g = await tryFetch(booksSearchURL(q, key), parseBooksResponse);
    if (g && g.length) return g;
    const o = await tryFetch(openLibraryURL(q), parseOpenLibrary);
    if (o) return o;
    if (g) return g;
    throw new Error('search failed');
  }
  C.books = { booksSearchURL, parseBooksResponse, openLibraryURL, parseOpenLibrary, searchBooks };
})(window.C = window.C || {});
