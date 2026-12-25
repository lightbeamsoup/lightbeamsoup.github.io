const pageSize = 40;

const fold = value => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();

export function searchTerms(value) {
  return fold(value).split(/\s+/).filter(Boolean);
}

export function matchesSearch(terms, fields) {
  const text = fold(fields.join(' '));
  return terms.every(term => text.includes(term));
}

function noteEditor({$, requestApi, onExpired, saved}) {
  const dialog = $('note-editor'), input = $('note-text'), status = $('note-status');
  const remove = $('note-remove'), form = $('note-form');
  let draft;

  function busy(value) {
    for (const control of dialog.querySelectorAll('button, textarea')) control.disabled = value;
  }
  function clear() {
    draft = null;
    dialog.close();
    busy(false);
    input.value = status.textContent = $('note-event').textContent = $('note-wine').textContent = '';
    input.setCustomValidity('');
  }
  async function submit(text) {
    const current = draft;
    if (!current || input.disabled) return;
    busy(true);
    status.textContent = 'Saving…';
    try {
      const response = await requestApi('history/note', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...current, text}), signal:AbortSignal.timeout(30000),
      });
      if (draft !== current) return;
      if (response.status === 401) return onExpired();
      const result = await response.json();
      if (draft !== current) return;
      if (!response.ok || !result.saved || !result.note) {
        status.textContent = result.error || 'Could not save your note. Please try again.';
        return;
      }
      clear();
      saved(result.note);
    } catch {
      if (draft === current) status.textContent = 'Could not confirm the save. Your draft is here to retry.';
    } finally {
      if (draft === current) busy(false);
    }
  }
  input.oninput = () => input.setCustomValidity(input.value.trim() ? '' : 'Enter a note to save.');
  form.onsubmit = event => { event.preventDefault(); void submit(input.value.trim()); };
  remove.onclick = () => {
    if (window.confirm('Remove your note from this history entry?')) void submit('');
  };
  $('note-cancel').onclick = clear;
  dialog.oncancel = event => { if (input.disabled) event.preventDefault(); };
  dialog.onclose = () => { if (!dialog.open && draft) clear(); };
  return {
    clear,
    open(entry) {
      const {text = '', revision = 0} = entry.personalNote ?? {};
      draft = {entryId:entry.entryId, revision};
      $('note-title').textContent = text ? 'Edit note' : 'Add note';
      $('note-event').textContent = [entry.date, entry.type].filter(Boolean).join(' · ');
      $('note-wine').textContent = entry.title;
      remove.hidden = !text;
      input.value = text;
      dialog.showModal();
      input.focus();
    },
  };
}

export function setupHistory({el, $, showWine, requestApi, onExpired, onSaved}) {
  const source = $('history-source'), search = $('history-search'), type = $('history-type');
  const noted = $('history-noted');
  let data = null, limit = pageSize;
  let bottles = new Map();
  const editor = noteEditor({$, requestApi, onExpired, saved(note) {
    const entry = data[source.value].find(row => row.entryId === note.entryId);
    if (entry) entry.personalNote = {text:note.text, revision:note.revision};
    const wine = bottles.get(note.wineId);
    if (wine) {
      wine.historyNotes = (wine.historyNotes || []).filter(n => n.entryId !== note.entryId);
      if (note.text) wine.historyNotes.unshift(note);
    }
    render(note.entryId);
    onSaved(note.text ? 'Note saved.' : 'Note removed.');
  }});

  function render(focusId) {
    const isLedger = source.value === 'transactions';
    $('activity-label').hidden = !isLedger;
    const terms = searchTerms(search.value);
    const entries = (data?.[source.value] || []).filter(entry =>
      (!isLedger || !type.value || entry.type === type.value) &&
      (!noted.checked || entry.personalNote?.text) &&
      matchesSearch(terms, [entry.title, entry.wineId, entry.date, entry.type, entry.personalNote?.text,
        ...Object.values(entry.details)]));
    const visible = entries.slice(0,limit);
    const list = $('history-list');
    const expanded = new Set([...list.querySelectorAll('details[open]')].map(item => item.dataset.id));
    list.replaceChildren();
    $('history-count').textContent = data ? visible.length + ' of ' + entries.length + ' entries' : '';
    $('history-more').hidden = visible.length >= entries.length;
    if (data && !entries.length) list.append(el('p', terms.length || noted.checked || (isLedger && type.value) ?
      'No entries match these filters.' : 'No entries recorded yet.', 'empty'));

    let group, lastDate, focus;
    for (const entry of visible) {
      const date = entry.date || 'Date unrecorded';
      if (date !== lastDate) {
        group = el('section', null, 'history-day');
        group.append(el('h2', date));
        list.append(group);
        lastDate = date;
      }
      const row = el('div', null, 'history-row');
      const item = el('details', null, 'history-entry');
      item.dataset.id = entry.entryId;
      item.open = expanded.has(entry.entryId);
      const summary = el('summary'), title = el('strong', entry.title);
      const quantity = entry.quantity ? entry.quantity + (entry.quantity === '1' ? ' bottle' : ' bottles') : '';
      const subtitle = isLedger ? [entry.type, quantity].filter(Boolean).join(' · ') :
        entry.details['Tasting Notes'] || entry.details.Notes || 'Tasting recorded';
      summary.append(title, el('span', subtitle, 'entry-activity'));
      const note = entry.personalNote?.text;
      if (note) summary.append(el('span', note, 'entry-note'));
      const fields = el('dl', null, 'entry-fields');
      for (const [label, value] of Object.entries({'Wine ID':entry.wineId, ...entry.details})) {
        if (value) fields.append(el('dt',label), el('dd',value));
      }
      item.append(summary, fields);
      if (bottles.get(entry.wineId)) {
        const open = el('button','View bottle details');
        open.setAttribute('aria-haspopup','dialog');
        open.onclick = () => {
          const acquisitions = data.transactions.filter(row => row.wineId === entry.wineId &&
            ['Purchase - In Hand','Purchase - Pending','Pickup'].includes(row.type));
          showWine(bottles.get(entry.wineId), acquisitions);
        };
        item.append(open);
      }
      row.append(item);
      if (entry.entryId) {
        const edit = el('button', note ? 'Edit note' : 'Add note', 'edit-note');
        edit.setAttribute('aria-label', [edit.textContent, entry.title, date, entry.type].join(', '));
        edit.setAttribute('aria-haspopup', 'dialog');
        edit.onclick = () => editor.open(entry);
        row.append(edit);
        if (entry.entryId === focusId) focus = edit;
      }
      group.append(row);
    }
    if (focusId) (focus || search).focus({preventScroll:true});
  }

  function resetPage() { limit = pageSize; render(); }
  source.onchange = resetPage;
  search.oninput = resetPage;
  type.onchange = resetPage;
  noted.onchange = resetPage;
  $('history-more').onclick = () => { limit += pageSize; render(); };

  return {
    update(next, wines = []) {
      bottles = new Map();
      for (const wine of wines) {
        if (wine.id) bottles.set(wine.id, bottles.has(wine.id) ? null : wine);
      }
      next = {...next, linkedIds:[...bottles.keys()].filter(id=>bottles.get(id))};
      if (JSON.stringify(data) === JSON.stringify(next)) return;
      data = next;
      const selected = type.value;
      const activities = [...new Set(data.transactions.map(entry => entry.type))].sort();
      type.replaceChildren(new Option('All activities',''), ...activities.map(name => new Option(name,name)));
      if (activities.includes(selected)) type.value = selected;
      render();
    },
    clear() {
      editor.clear();
      data = null;
      bottles.clear();
      source.value = 'transactions';
      search.value = '';
      noted.checked = false;
      type.replaceChildren(new Option('All activities',''));
      $('history-status').textContent = '';
      resetPage();
    }
  };
}
