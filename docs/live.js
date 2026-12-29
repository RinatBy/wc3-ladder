(() => {
  const status = document.getElementById('live-status');
  const matches = document.getElementById('live-matches');
  const colours = [
    'красный', 'синий', 'бирюзовый', 'фиолетовый', 'жёлтый', 'оранжевый',
    'зелёный', 'розовый', 'серый', 'голубой', 'тёмно-зелёный', 'коричневый',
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

  function showMessage(message) {
    if (status.textContent !== message) status.textContent = message;
  }

  function card(match) {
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
    for (const [label, includes] of sections) {
      const members = match.members.filter(includes);
      if (!members.length) continue;
      const group = document.createElement('div');
      const heading = document.createElement('h4');
      heading.textContent = label;
      const list = document.createElement('ul');
      for (const member of members) {
        const row = document.createElement('li');
        const player = [member.name];
        if (member.slot) player.push(`слот ${member.slot}`);
        if (colours[member.colour]) player.push(colours[member.colour]);
        if (member.hero) {
          const profile = match.id.split('-', 1)[0];
          player.push(heroNames.get(`${profile}:${member.hero}`) ?? `код героя ${member.hero}`);
        }
        row.textContent = player.join(' · ');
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
      const response = await fetch('https://maps.wc3.uplay2.ru/api/ranked/live', {
        cache: 'no-store',
        credentials: 'omit',
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) throw new Error('Live matches unavailable');
      const data = await response.json();
      matches.replaceChildren(...data.matches.map(card));
      if (data.matches.length) {
        showMessage(data.state === 'partial' ? 'Доступны данные от части рейтинговых ботов.' : '');
      } else {
        showMessage(data.state === 'partial' ? 'На подключённых ботах сейчас нет матчей.'
          : 'Сейчас нет идущих матчей.');
      }
    } catch {
      matches.replaceChildren();
      showMessage('Данные о текущих матчах недоступны.');
    } finally {
      window.setTimeout(refresh, 4000);
    }
  }

  refresh();
})();
