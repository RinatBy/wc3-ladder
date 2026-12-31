(()=>{
function poolForLocation(pathname, search=''){
 const match=pathname.match(/^\/(lod|classic)(?:\/|$)/);
 return match?match[1]:new URLSearchParams(search).get('pool')==='lod'?'lod':'classic';
}
function ladderUrl(pool, values={}){
 const query=new URLSearchParams();
 for(const key of ['q','sort','dir','page','player','match']){
  const value=values[key];
  if(value==null||value===''||(key==='sort'&&value==='rank')||(key==='dir'&&value==='asc')||(key==='page'&&Number(value)<=1))continue;
  query.set(key,String(value));
 }
 return '/'+(pool==='lod'?'lod':'classic')+'/'+(query.size?'?'+query:'');
}
function legacyLadderTarget(search){
 const values=new URLSearchParams(search);
 if(!['pool','mode','q','sort','dir','page','player','match'].some(key=>values.has(key)))return null;
 return ladderUrl(poolForLocation('/',search),Object.fromEntries(values));
}

const legacyTarget=legacyLadderTarget(location.search);
if (legacyTarget) {
 location.replace(legacyTarget + location.hash);
 return;
}

const accountStatus = document.getElementById('ranked-account-status');
const accountLink = document.getElementById('ranked-account-link');
const profile = document.getElementById('ranked-profile');
const avatar = document.getElementById('ranked-profile-avatar');
const playerName = document.getElementById('ranked-profile-name');
const balance = document.getElementById('ranked-profile-balance');
const playerHistory = document.getElementById('ranked-player-history');
const playerLink = document.getElementById('ranked-player-link');
let publicPlayers;
let profileRequest;

async function showRankedAccount() {
 const response = await fetch('https://maps.wc3.uplay2.ru/api/ranked/me', {
  credentials: 'include',
  cache: 'no-store',
  signal: AbortSignal.timeout(7000),
 });
 if (response.status === 401 || response.status === 403) {
  const {error} = await response.json();
  if (error !== 'discord_required' && error !== 'battle_required') throw new Error('Ranked account unavailable');
  profile.hidden = true;
  playerHistory.hidden = true;
  avatar.removeAttribute('src');
  playerName.textContent = '';
  balance.textContent = '';
  accountStatus.textContent = '';
  accountLink.textContent = error === 'battle_required' ? 'Подтвердить Battle.net' : 'Войти для рейтинговых игр';
  return;
 }
 if (!response.ok) throw new Error('Ranked account unavailable');

 const {battle_name: nick, discord_avatar: picture, xp_balance: xp} = await response.json();
 if (typeof nick !== 'string' || !nick) throw new Error('Invalid ranked profile');
 if (typeof picture === 'string' && picture.startsWith('https://cdn.discordapp.com/')) {
  if (avatar.getAttribute('src') !== picture) avatar.src = picture;
  avatar.hidden = false;
 } else {
  avatar.hidden = true;
  avatar.removeAttribute('src');
 }
 playerName.textContent = nick;
 balance.textContent = Number.isSafeInteger(xp) && xp >= 0
  ? `Баланс XP · ${xp.toLocaleString('ru-RU')}`
  : 'Баланс XP готовится…';
 accountStatus.textContent = '';
 accountLink.textContent = 'Настройки входа';
 profile.hidden = false;
 publicPlayers ??= JSON.parse(document.getElementById('rankings-data').textContent).pools?.overall?.players ?? [];
 const player = publicPlayers.find(
  row => row.name.toLowerCase() === nick.toLowerCase(),
 );
 playerHistory.hidden = !player;
 if (player) playerLink.href = '/overall/?' + new URLSearchParams({player: player.name});
}

function refreshRankedAccount() {
 if (document.hidden || profileRequest) return;
 profileRequest = showRankedAccount().catch(() => {
  accountStatus.textContent = 'Не удалось обновить профиль.';
 }).finally(() => { profileRequest = null; });
}

refreshRankedAccount();
document.addEventListener('visibilitychange', refreshRankedAccount);
window.addEventListener('pageshow', event => { if (event.persisted) refreshRankedAccount(); });
setInterval(() => { if (!profile.hidden) refreshRankedAccount(); }, 30000);
})();
