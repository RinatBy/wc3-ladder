(() => {
  const status = document.getElementById('live-status');
  const matches = document.getElementById('live-matches');
  const colours = [
    ['красный', '#ff0303'], ['синий', '#0042ff'], ['бирюзовый', '#1ce6b9'],
    ['фиолетовый', '#540081'], ['жёлтый', '#ffff01'], ['оранжевый', '#fe8a0e'],
    ['зелёный', '#20c000'], ['розовый', '#e55bb0'], ['серый', '#959697'],
    ['голубой', '#7ebff1'], ['тёмно-зелёный', '#106246'], ['коричневый', '#4e2a04'],
  ];
  const sections = [
    ['Свет', member => member.role === 'player' && member.team === 0],
    ['Тьма', member => member.role === 'player' && member.team === 1],
    ['Судьи', member => member.role === 'referee'],
    ['Зрители', member => member.role === 'observer'],
    ['Зрители и судьи', member => member.role === 'spectator'],
  ];
  const heroNames = new Map();
  const history = document.getElementById('rankings-data');
  if (history) {
    const snapshot = JSON.parse(history.textContent);
    for (const match of snapshot.pools?.overall?.matches ?? []) {
      for (const player of match.players) {
        if (player.hero && player.hero_name) {
          heroNames.set(`${match.map_profile}:${player.hero}`, player.hero_name);
        }
      }
    }
  }
  const portraits = fetch('/data/live-heroes.json', {signal: AbortSignal.timeout(4000)})
    .then(response => response.ok ? response.json() : {})
    .catch(() => ({}));
  let previousMatches;

  function showMessage(message) {
    if (status.textContent !== message) status.textContent = message;
  }

  function heroPortrait(profile, code, catalogue) {
    const [name, path] = catalogue[profile]?.[code] ?? [heroNames.get(`${profile}:${code}`) ?? code];
    const label = document.createElement('span');
    label.textContent = name;
    if (!path) return label;

    const portrait = document.createElement('img');
    portrait.className = 'live-hero-portrait';
    portrait.src = '/' + path;
    portrait.alt = name;
    portrait.title = name;
    portrait.width = 26;
    portrait.height = 26;
    portrait.decoding = 'async';
    portrait.addEventListener('error', () => portrait.replaceWith(label), {once: true});
    return portrait;
  }

  function card(match, catalogue) {
    const article = document.createElement('article');
    article.className = 'live-match';
    const title = document.createElement('h3');
    title.textContent = match.name;
    const info = document.createElement('p');
    const details = [match.map, match.state === 'loading' ? 'загрузка' : 'идёт матч'];
    if (match.mode) details.push(`Режим -${match.mode}`);
    details.push('состав на старте');
    info.textContent = details.join(' · ');
    const roster = document.createElement('div');
    roster.className = 'live-roster';
    const profile = match.id.split('-', 1)[0];
    for (const [label, includes] of sections) {
      const members = match.members.filter(includes);
      if (!members.length) continue;
      const group = document.createElement('div');
      const heading = document.createElement('h4');
      heading.textContent = label;
      const list = document.createElement('ul');
      for (const member of members) {
        const row = document.createElement('li');
        const colour = colours[member.colour];
        if (colour) {
          const swatch = document.createElement('span');
          swatch.className = 'live-player-colour';
          swatch.style.backgroundColor = colour[1];
          swatch.title = colour[0];
          swatch.setAttribute('role', 'img');
          swatch.setAttribute('aria-label', `Цвет игрока: ${colour[0]}`);
          row.append(swatch);
        }
        const nick = document.createElement('span');
        nick.textContent = member.name;
        row.append(nick);
        if (member.hero) row.append(heroPortrait(profile, member.hero, catalogue));
        if (member.hero && Number.isInteger(member.hero_level) && member.hero_level >= 1 && member.hero_level <= 25) {
          const level = document.createElement('span');
          level.className = 'live-hero-level';
          level.textContent = `Ур.\u00a0${member.hero_level}`;
          level.title = `Уровень героя: ${member.hero_level}`;
          row.append(level);
        }
        list.append(row);
      }
      group.append(heading, list);
      roster.append(group);
    }
    article.append(title, info, roster);
    return article;
  }

  async function refresh() {
    try {
      const [response, catalogue] = await Promise.all([
        fetch('https://maps.wc3.uplay2.ru/api/ranked/live', {
          cache: 'no-store',
          credentials: 'omit',
          signal: AbortSignal.timeout(6000),
        }),
        portraits,
      ]);
      if (!response.ok) throw new Error('Live matches unavailable');
      const data = await response.json();
      const currentMatches = JSON.stringify(data.matches);
      if (currentMatches !== previousMatches) {
        matches.replaceChildren(...data.matches.map(match => card(match, catalogue)));
        previousMatches = currentMatches;
      }
      if (data.matches.length) {
        showMessage(data.state === 'partial' ? 'Доступны данные от части рейтинговых ботов.' : '');
      } else {
        showMessage('Сейчас никто не играет');
      }
    } catch {
      previousMatches = undefined;
      matches.replaceChildren();
      showMessage('Данные о текущих матчах недоступны.');
    } finally {
      window.setTimeout(refresh, 4000);
    }
  }

  refresh();
})();
