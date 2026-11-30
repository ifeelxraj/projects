import { el } from '../shared/between_us_dom.mjs';
const $ = (id) => document.getElementById(id);
export function roomSocial(command, task, form) {
  let door = '',
    last = 0,
    seen = 0,
    chat = false;
  function view(showChat, focus = false) {
    chat = showChat;
    $('chat-view').hidden = !chat;
    $('mix-view').hidden = chat;
    $('view-mix').setAttribute('aria-pressed', String(!chat));
    $('view-chat').setAttribute('aria-pressed', String(chat));
    if (chat) seen = last;
    $('unread').textContent = last > seen ? `(${last - seen})` : '';
    if (focus) {
      if ($('status').dataset.kind === 'ok') $('status').replaceChildren();
      $(chat ? 'chat-view' : 'mix-view').scrollIntoView({ block: 'nearest' });
    }
  }
  $('view-mix').onclick = () => view(false, true);
  $('view-chat').onclick = () => view(true, true);
  function button(label, op, target) {
    const b = el('button', { type: 'button', class: 'subtle' }, label);
    b.onclick = () => task(b, () => command(op, { target }));
    return b;
  }
  form('chat-form', (b) =>
    task(b, async () => {
      const value = $('chat-text').value;
      if ((await command('chat', { text: value })) && $('chat-text').value === value)
        $('chat-text').value = '';
    }),
  );
  return {
    render(s) {
      const host = s.self.role === 'host',
        guests = s.people.filter((p) => p.role === 'guest');
      $('presence').textContent =
        `${s.self.name} · ${host ? 'Hosting' : 'Admitted guest'} · ${guests.length} of ${s.guestLimit} guest seats · ${s.state.queue.length} songs`;
      $('people').textContent = s.people
        .map(
          (p) =>
            `${p.name}${p.role === 'host' ? ' (host)' : ''}${p.online ? '' : ' · away'}`,
        )
        .join(' · ');
      $('end-room').hidden = $('host-tools').hidden = !host;
      $('leave').hidden = host;
      const signature = JSON.stringify([s.waiting, guests.map((p) => p.id)]);
      if (host && signature !== door) {
        door = signature;
        $('door-title').textContent = s.waiting.length
          ? `At the door · ${s.waiting.length} waiting`
          : 'No one waiting';
        $('requests').replaceChildren(
          ...s.waiting.map((p) => {
            const yes = button(`Admit ${p.name}`, 'admit', p.id);
            yes.disabled = guests.length >= s.guestLimit;
            return el(
              'div',
              { class: 'door-row' },
              el('strong', {}, p.name),
              yes,
              button(`Decline ${p.name}`, 'decline', p.id),
            );
          }),
        );
        $('seat-tools').replaceChildren(
          ...guests.map((p) => button(`Release ${p.name}’s seat`, 'remove-guest', p.id)),
        );
      }
      const list = $('messages'),
        paper = list.parentNode,
        atEnd = paper.scrollTop + paper.clientHeight >= paper.scrollHeight - 12;
      for (const m of s.messages) {
        if (m.seq <= last) continue;
        list.append(
          el(
            'article',
            {
              class: 'chat-note' + (m.sender === s.self.id ? ' mine' : ''),
              'data-seq': m.seq,
            },
            el(
              'small',
              {},
              `${m.name}${m.role === 'host' ? ' · host' : ''} · ${new Date(m.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
            ),
            el('p', {}, m.text),
          ),
        );
        last = m.seq;
      }
      while (
        list.childElementCount &&
        +list.firstChild.dataset.seq < (s.messages[0]?.seq ?? 0)
      )
        list.firstChild.remove();
      $('empty-chat').hidden = !!last;
      if (chat) {
        seen = last;
        if (atEnd) paper.scrollTop = paper.scrollHeight;
      }
      $('unread').textContent = last > seen ? `(${last - seen})` : '';
    },
    reset() {
      door = '';
      last = seen = 0;
      view(false);
      $('messages').replaceChildren();
      $('chat-form').reset();
      $('requests').replaceChildren();
      $('seat-tools').replaceChildren();
      $('people').textContent = '';
    },
  };
}
