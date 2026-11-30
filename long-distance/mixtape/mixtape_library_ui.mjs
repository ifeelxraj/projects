import { playlistFile } from './mixtape_playlist_file.mjs';
import { el } from '../shared/between_us_dom.mjs';
const $ = (id) => document.getElementById(id);
export function libraryPanel({ call, commit, task, form }) {
  let draft = null,
    gen = 0,
    next = null,
    groups = [],
    fileSeq = 0;
  $('redirect-hint').textContent = location.origin + '/api/spotify/callback';
  const note = (s) => {
    $('library-note').textContent = s;
  };
  function discard() {
    gen++;
    draft = null;
    $('draft').hidden = true;
    $('draft-songs').replaceChildren();
  }
  function hideAuthorize() {
    $('authorize').hidden = true;
    $('authorize').removeAttribute('href');
  }
  async function status() {
    const c = await call({ cmd: 'status' });
    if (!c) return;
    $('library-config').textContent = [
      c.youtube
        ? 'YouTube: public or unlisted playlists.'
        : 'YouTube: the laptop host can enable playlist links with YOUTUBE_API_KEY.',
      c.spotify
        ? 'Spotify: connect your own account to read playlists.'
        : 'Spotify: the laptop host can enable Connect with a client ID and redirect URI.',
      'A list of individual song links works without either setup.',
    ].join(' ');
    $('connect-spotify').disabled = !c.spotify;
    $('connect-spotify').hidden = c.connected;
    $('disconnect-spotify').hidden = !c.connected;
    $('list-playlists').hidden = !c.spotify;
    if (c.connected) hideAuthorize();
    return c;
  }
  $('library').ontoggle = () => {
    if ($('library').open) status().catch((e) => note(e.message));
  };
  window.addEventListener('focus', () => {
    if ($('library').open) status().catch((e) => note(e.message));
  });
  $('connect-spotify').onclick = () =>
    task($('connect-spotify'), async () => {
      const r = await call({ cmd: 'connect' });
      if (!r) return;
      const a = $('authorize');
      a.href = r.authorize;
      a.hidden = false;
      note(
        'Select Continue on Spotify, approve there, then return and choose Show my playlists. No passwords are entered here.',
      );
    });
  $('disconnect-spotify').onclick = () =>
    task($('disconnect-spotify'), async () => {
      if (!(await call({ cmd: 'disconnect' }))) return;
      discard();
      hideAuthorize();
      $('library-list').replaceChildren();
      $('library-more').hidden = true;
      await status();
      note('Spotify disconnected from this seat. Songs already shared stay in the queue.');
    });
  async function browse(offset) {
    const c = await status();
    if (!c) return;
    if (!c.connected) throw Error('Connect Spotify and finish authorization first.');
    const r = await call({ cmd: 'playlists', offset });
    if (!r) return;
    if (!offset) $('library-list').replaceChildren();
    for (const p of r.items) {
      const b = el('button', { class: 'subtle', type: 'button' }, p.name);
      b.onclick = () => {
        discard();
        $('playlist-url').value = 'https://open.spotify.com/playlist/' + p.id;
        note('Selected ' + p.name + '. Choose Preview playlist.');
      };
      $('library-list').append(b);
    }
    next = r.next;
    $('library-more').hidden = next === null;
    note(
      r.items.length
        ? 'Choose one of your playlists, or paste a playlist URL.'
        : 'No playlists on this page. Paste a playlist URL instead.',
    );
  }
  $('list-playlists').onclick = () => task($('list-playlists'), () => browse(0));
  $('library-more').onclick = () => task($('library-more'), () => browse(next));
  async function preview(data, fileMore = false) {
    discard();
    const epoch = gen;
    note('Reading your songs…');
    try {
      const d = await call(data);
      if (d && gen === epoch) {
        draft = d.draftId;
        $('draft').hidden = false;
        $('draft-summary').textContent =
          `${d.tracks.length} song(s) fit in the queue. ${d.summary.skipped} unavailable item(s) skipped.${d.summary.more || fileMore ? ' More items remain; this preview is limited.' : ''}`;
        $('draft-songs').replaceChildren(...d.tracks.map((t) => el('li', {}, t.label)));
        note('Private preview. Nothing added yet.');
      }
    } catch (e) {
      if (gen === epoch) note(e.message);
    }
  }
  function clearFile() {
    fileSeq++;
    groups = [];
    $('file-choices').hidden = $('preview-file').hidden = true;
    $('file-group').replaceChildren();
  }
  $('playlist-file').onchange = async () => {
    discard();
    clearFile();
    const my = fileSeq,
      file = $('playlist-file').files[0];
    if (!file) return;
    try {
      const g = await playlistFile(file);
      if (my !== fileSeq) return;
      groups = g;
      $('file-group').replaceChildren(
        ...g.map((p, i) =>
          el('option', { value: i }, `${p.name} · ${p.links.length} tracks`),
        ),
      );
      $('file-choices').hidden = $('preview-file').hidden = false;
      note('File read locally. Only links in the selected preview will be looked up.');
    } catch (e) {
      if (my === fileSeq) note(e.message);
    }
  };
  $('file-group').onchange = discard;
  $('preview-file').onclick = () =>
    task($('preview-file'), () => {
      const g = groups[+$('file-group').value];
      if (g)
        return preview({ cmd: 'links', links: g.links.slice(0, 30) }, g.links.length > 30);
    });
  $('playlist-url').oninput = $('song-links').oninput = discard;
  form('playlist-form', (b) =>
    task(b, () => preview({ cmd: 'preview', url: $('playlist-url').value })),
  );
  form('links-form', (b) =>
    task(b, () =>
      preview({
        cmd: 'links',
        links: $('song-links')
          .value.trim()
          .split(/\r?\n/)
          .map((x) => x.trim())
          .filter(Boolean),
      }),
    ),
  );
  $('import-songs').onclick = () =>
    task($('import-songs'), async () => {
      if (draft && (await commit(draft))) {
        discard();
        note('Added these songs, in order, to the room queue.');
      }
    });
  return {
    reset() {
      discard();
      clearFile();
      $('playlist-file').value = '';
      next = null;
      $('library').open = false;
      $('playlist-form').reset();
      $('links-form').reset();
      hideAuthorize();
      $('library-list').replaceChildren();
      $('library-more').hidden = true;
      note('');
    },
  };
}
