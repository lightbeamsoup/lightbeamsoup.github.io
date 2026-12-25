import {bottleSize, sizeLabel} from './bottle-size.js';

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 4,
});
const formatCost = value => dollars.format(value / 1_000_000_000);

export function setupCellarChat({$, el, requestApi, onExpired}) {
  const dialog = $('chat');
  const form = $('question-form');
  const question = $('question');
  const log = $('conversation');
  const send = $('send');
  const pair = $('suggest-pairing');
  const usageButton = $('usage-remaining');
  const usageStatus = $('usage-status');
  const status = $('chat-status');
  let history = [];
  let selectedWine = '';
  let activeQuestion;
  let activeUsage;

  function addMessage(label, content) {
    const message = el('p');
    message.append(el('b', label), document.createTextNode(content));
    log.append(message);
  }

  function showMatches({matches, picks}) {
    if (!matches.totalEntries) return;
    const results = el('div', null, 'cellar-matches');
    const total = matches.totalBottles;
    const heading = matches.alternativesFor ? 'Other options on hand'
      : picks.length ? 'Suggested from your rack'
      : matches.includesPast ? `${matches.totalEntries} matching ${matches.totalEntries === 1 ? 'wine' : 'wines'} · ${total} on hand`
      : `${total} matching ${total === 1 ? 'bottle' : 'bottles'} on hand`;
    results.append(el('p', heading));
    const list = el('ul');
    const matchingPicks = picks.length ? picks.map(id => matches.bottles.find(wine => wine.id === id)) : matches.bottles;
    for (const wine of matchingPicks) {
      if (!wine) continue;
      const item = el('li');
      const text = [wine.producer, wine.name || wine.grape, wine.vintage].filter(Boolean).join(' ') || wine.id;
      const link = el('a', [text, sizeLabel(wine.size)].filter(Boolean).join(' · '));
      link.href = '#wine=' + encodeURIComponent(wine.id);
      link.addEventListener('click', event => {
        if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) dialog.close();
      });
      const location = [wine.location, wine.shelf].filter(Boolean).join(' · ');
      item.append(link, el('span', wine.quantity ? `${wine.quantity} on hand · ${location}` : 'Out of stock'));
      if (wine.noteMatches?.length) item.append(el('span', wine.noteMatches[0].excerpt, 'note-hit'));
      list.append(item);
    }
    results.append(list);
    if (!picks.length && !matches.alternativesFor && matches.totalEntries > matches.bottles.length) {
      results.append(el('p', `Showing ${matches.bottles.length} of ${matches.totalEntries} matching wine entries.`));
    }
    log.append(results);
  }

  async function request(path, controller, options) {
    const response = await requestApi(path, {
      ...options,
      cache: 'no-store',
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(110_000)]),
    });
    if (controller.signal.aborted) return null;
    if (response.status === 401) {
      onExpired();
      return null;
    }
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) throw Error(data?.error || 'Ask My Cellar is temporarily unavailable.');
    return data;
  }

  async function readUsage() {
    const controller = new AbortController();
    activeUsage = controller;
    usageButton.disabled = true;
    usageStatus.textContent = 'Checking usage…';
    try {
      const data = await request('ask-cellar/usage', controller);
      if (!data || activeUsage !== controller) return;
      const held = data.reserved > 0 ? ` · ${formatCost(data.reserved)} reserved` : '';
      usageStatus.textContent = `${formatCost(data.remaining)} left of ${formatCost(data.budget)} this month · ${formatCost(data.spent)} used${held}`;
    } catch (error) {
      if (activeUsage === controller) usageStatus.textContent = error.message;
    } finally {
      if (activeUsage === controller) {
        activeUsage = null;
        usageButton.disabled = false;
      }
    }
  }

  usageButton.onclick = readUsage;
  pair.onclick = () => {
    const prefix = 'Pick a wine I have on hand to pair with ';
    const draft = question.value.trim();
    if (!draft.startsWith(prefix)) question.value = prefix + draft;
    question.focus();
    question.setSelectionRange(question.value.length, question.value.length);
  };

  form.onsubmit = async event => {
    event.preventDefault();
    const prompt = question.value.trim();
    if (!prompt || activeQuestion) return;
    const controller = new AbortController();
    activeQuestion = controller;
    send.disabled = true;
    status.textContent = 'Checking the live rack…';
    const content = selectedWine ? `Wine in view: ${selectedWine}\n${prompt}` : prompt;
    const next = [...history.slice(-4), {role: 'user', content: content.slice(0, 2000)}];
    try {
      const data = await request('ask-cellar', controller, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({messages: next}),
      });
      if (!data || activeQuestion !== controller) return;
      addMessage('You', prompt);
      addMessage('Ask My Cellar', data.answer);
      showMatches(data);
      history = [...next, {role: 'assistant', content: data.answer.slice(0, 2000)}];
      if (question.value.trim() === prompt) question.value = '';
      status.textContent = '';
      if (usageStatus.textContent && !activeUsage) void readUsage();
    } catch (error) {
      if (activeQuestion === controller) status.textContent = error.message;
    } finally {
      if (activeQuestion === controller) {
        activeQuestion = null;
        send.disabled = false;
      }
    }
  };

  return {
    open(wine) {
      selectedWine = wine ? [wine.producer, wine.name, wine.year, bottleSize(wine.size)].filter(Boolean).join(' ').slice(0, 180) : '';
      $('chat-context').textContent = selectedWine;
      if (!dialog.open) dialog.showModal();
    },
    clear() {
      activeQuestion?.abort();
      activeUsage?.abort();
      activeQuestion = activeUsage = null;
      history = [];
      selectedWine = '';
      dialog.close();
      log.replaceChildren();
      question.value = status.textContent = usageStatus.textContent = $('chat-context').textContent = '';
      send.disabled = usageButton.disabled = false;
    },
  };
}
