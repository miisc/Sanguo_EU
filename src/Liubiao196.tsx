import { useEffect, useState } from 'react';
import {
  applyLiubiao196Command,
  createLiubiao196State,
  deserializeLiubiao196State,
  getLiubiao196CityYields,
  liubiao196Roads,
  serializeLiubiao196State,
  type Liubiao196Command,
  type Liubiao196State
} from './simulation/liubiao196';

const seed = 196;
const factionColor: Record<string, string> = {
  'liu-biao': '#ad3d32', 'zhang-xiu': '#a66d2f', 'cao-cao': '#3e6f94', 'yuan-shao': '#76528c',
  'he-yi': '#627b3d', 'huang-shao': '#9b8425', 'liu-pi': '#47715a', 'he-man': '#996341',
  'local-xuchang': '#687168', 'local-ruyang': '#536d70', 'local-chen': '#82745d'
};

function storageKey(slot: number) { return `sanguo-eu-liubiao196-slot-${slot}`; }
const minMapZoom = 0.75;
const maxMapZoom = 2.5;
const mapZoomStep = 0.25;

export default function Liubiao196() {
  const [state, setState] = useState<Liubiao196State>(() => createLiubiao196State(seed));
  const [selectedCityId, setSelectedCityId] = useState('xiangyang');
  const [selectedFactionId, setSelectedFactionId] = useState('liu-biao');
  const [panelMode, setPanelMode] = useState<'city' | 'faction' | null>('city');
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [mapZoom, setMapZoom] = useState(1);
  const [mapPan, setMapPan] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const [message, setMessage] = useState('请选择城市，开始经营荆州。');
  const [campaignDraft, setCampaignDraft] = useState<{ fromCityId: string; commanderId: string; deputyId: string; infantry: number; cavalry: number; navy: number; food: number } | null>(null);

  const dispatch = (command: Liubiao196Command) => {
    try {
      setState((current) => applyLiubiao196Command(current, command));
      setMessage('命令已执行。');
    } catch (error) {
      setMessage(error instanceof Error ? error.message.replace('Liubiao 196 command failed: ', '操作失败：') : '操作失败。');
    }
  };

  const hasBlockingNotification = state.notifications.some((notification) => notification.pause);
  useEffect(() => {
    if (!running || hasBlockingNotification) return undefined;
    const timer = window.setInterval(() => setState((current) => current.notifications.some((notification) => notification.pause)
      ? current
      : applyLiubiao196Command(current, { type: 'advance-day' })), 700 / speed);
    return () => window.clearInterval(timer);
  }, [running, speed, hasBlockingNotification]);

  const selectedCity = state.cities.find((city) => city.id === selectedCityId) ?? state.cities[0];
  const selectedCityYields = getLiubiao196CityYields(selectedCity);
  const selectedOwner = state.factions.find((faction) => faction.id === selectedCity.ownerFactionId);
  const player = state.factions.find((faction) => faction.id === 'liu-biao')!;
  const selectedFaction = state.factions.find((faction) => faction.id === selectedFactionId) ?? player;
  const playerCities = state.cities.filter((city) => city.ownerFactionId === player.id);
  const playerPersons = state.persons.filter((person) => person.factionId === player.id);
  const factionCities = state.cities.filter((city) => city.ownerFactionId === selectedFaction.id);
  const factionPersons = state.persons.filter((person) => person.factionId === selectedFaction.id);
  const factionArmies = state.armies.filter((army) => army.factionId === selectedFaction.id);
  const visibleNotification = state.notifications[0];
  const changeMapZoom = (delta: number) => setMapZoom((zoom) => Math.min(maxMapZoom, Math.max(minMapZoom, Math.round((zoom + delta) * 100) / 100)));
  const openCityPanel = (cityId: string) => { setSelectedCityId(cityId); setPanelMode('city'); };
  const openFactionPanel = (factionId = player.id) => { setSelectedFactionId(factionId); setPanelMode('faction'); };
  const selectedCityOfficers = state.persons.filter((person) => person.cityId === selectedCity.id);
  const selectMapCity = (cityId: string) => {
    if (!campaignDraft) { openCityPanel(cityId); return; }
    const source = state.cities.find((city) => city.id === campaignDraft.fromCityId);
    const target = state.cities.find((city) => city.id === cityId);
    if (!source || !target || target.ownerFactionId === player.id || !liubiao196Roads.some(([from, to]) => from === source.id && to === target.id || to === source.id && from === target.id)) {
      setMessage('请选择与出发城市相邻的敌方城市，或取消出征编组。');
      return;
    }
    dispatch({ type: 'launch-campaign', factionId: player.id, ...campaignDraft, targetCityId: cityId });
    setCampaignDraft(null);
    openCityPanel(cityId);
  };

  const save = (slot: number) => {
    try {
      window.localStorage.setItem(storageKey(slot), serializeLiubiao196State(state));
      setMessage(`已保存至槽位 ${slot}。`);
    } catch { setMessage('保存失败：浏览器拒绝本地存储。'); }
  };
  const load = (slot: number) => {
    try {
      const saved = window.localStorage.getItem(storageKey(slot));
      if (!saved) { setMessage(`槽位 ${slot} 为空。`); return; }
      setState(deserializeLiubiao196State(saved));
      setRunning(false);
      setMessage(`已读取槽位 ${slot}。`);
    } catch { setMessage('读取失败：存档无效。'); }
  };

  return (
    <main className="app-shell">
      <div className="hud liubiao196-shell">
        <header className="topbar" aria-label="刘表势力状态">
          <div className="topbar-brand">
            <button className="country-seal" type="button" aria-label="打开刘表势力面板" onClick={() => openFactionPanel()}>刘</button>
            <div><span className="campaign-kicker">汉末群雄 · 建安元年</span><h1>三国志：刘表 196</h1><span className="muted">荆州牧 · 襄阳</span></div>
          </div>
          <dl className="topbar-ledger stats">
            <div><dt>势力</dt><dd>{player.name}</dd></div><div><dt>黄金</dt><dd>{player.resources.gold.toLocaleString()}</dd></div>
            <div><dt>粮草</dt><dd>{player.resources.food.toLocaleString()}</dd></div><div><dt>郡县</dt><dd>{playerCities.length}</dd></div>
          </dl>
          <div className="topbar-tools">
            <div className="calendar-readout"><span>建安</span><strong>{state.date.year}年 {state.date.month}月 {state.date.day}日</strong></div>
            <button type="button" aria-pressed={!running} onClick={() => setRunning(false)}>暂停</button>
            <button type="button" aria-pressed={running && speed === 1} onClick={() => { setRunning(true); setSpeed(1); }}>1×</button>
            <button type="button" aria-pressed={running && speed === 2} onClick={() => { setRunning(true); setSpeed(2); }}>2×</button>
            <details className="save-drop">
              <summary>存档</summary>
              <div className="save-menu" aria-label="存档菜单">
                {[1, 2, 3].map((slot) => <div className="liubiao-slot" key={slot}>
                  <span>槽位 {slot}</span>
                  <button type="button" aria-label={`保存槽位 ${slot}`} onClick={() => save(slot)}>保存</button>
                  <button type="button" aria-label={`读取槽位 ${slot}`} onClick={() => load(slot)}>读取</button>
                </div>)}
              </div>
            </details>
          </div>
        </header>

        <div className={`hud-body liubiao196-body${panelMode ? ' has-object-panel' : ''}`}>
          <section className="map-stage" aria-label="荆州战略地图" onWheel={(event) => { event.preventDefault(); changeMapZoom(event.deltaY < 0 ? mapZoomStep : -mapZoomStep); }} onPointerDown={(event) => {
            const target = event.target as { closest?: (selector: string) => unknown };
            if (typeof target.closest === 'function' && target.closest('button')) return;
            if (typeof event.currentTarget.setPointerCapture === 'function') event.currentTarget.setPointerCapture(event.pointerId);
            setDragStart({ x: event.clientX, y: event.clientY, panX: mapPan.x, panY: mapPan.y });
          }} onPointerMove={(event) => {
            if (!dragStart) return;
            setMapPan({ x: dragStart.panX + event.clientX - dragStart.x, y: dragStart.panY + event.clientY - dragStart.y });
          }} onPointerUp={(event) => {
            if (typeof event.currentTarget.hasPointerCapture === 'function' && event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
            setDragStart(null);
          }} onPointerCancel={() => setDragStart(null)}>
            <div className="map-world" style={{ transform: `translate(${mapPan.x}px, ${mapPan.y}px) scale(${mapZoom})` }}>
              <svg className="atlas-map" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="荆州势力地图">
                <path className="atlas-river" d="M3 66 C18 63 22 71 34 68 S54 62 66 69 S83 78 98 72" />
                <path className="atlas-river atlas-river-small" d="M36 14 C39 24 34 32 40 41 S45 54 39 64" />
                <path className="atlas-river-glint" d="M3 66 C18 63 22 71 34 68 S54 62 66 69 S83 78 98 72" />
                <path className="atlas-river-glint atlas-river-small-glint" d="M36 14 C39 24 34 32 40 41 S45 54 39 64" />
                {liubiao196Roads.map(([from, to]) => {
                  const start = state.cities.find((city) => city.id === from)!;
                  const end = state.cities.find((city) => city.id === to)!;
                  return <g key={`${from}-${to}`}><line className="atlas-road-halo" x1={start.x} y1={start.y} x2={end.x} y2={end.y} /><line className="atlas-road" x1={start.x} y1={start.y} x2={end.x} y2={end.y} /></g>;
                })}
              </svg>
              {state.cities.map((city) => <button
                key={city.id} type="button" className={`liubiao-city ${city.id === selectedCity.id ? 'is-selected' : ''}`}
                style={{ left: `${city.x}%`, top: `${city.y}%`, '--faction-color': factionColor[city.ownerFactionId] } as React.CSSProperties}
                aria-label={city.name} title={`${city.name} · ${state.factions.find((faction) => faction.id === city.ownerFactionId)?.name ?? city.ownerFactionId}`}
                onClick={() => selectMapCity(city.id)}><span className="city-marker" aria-hidden="true" />{city.name}</button>)}
            </div>
            <div className="map-zoom-controls" role="group" aria-label="地图缩放">
              <button type="button" aria-label="缩小地图" disabled={mapZoom <= minMapZoom} onClick={() => changeMapZoom(-mapZoomStep)}>−</button>
              <span aria-live="polite">{Math.round(mapZoom * 100)}%</span>
              <button type="button" aria-label="放大地图" disabled={mapZoom >= maxMapZoom} onClick={() => changeMapZoom(mapZoomStep)}>+</button>
              <button type="button" aria-label="重置地图缩放" onClick={() => { setMapZoom(1); setMapPan({ x: 0, y: 0 }); }}>重置</button>
            </div>
            <div className="map-caption"><span>政治地图</span><span>建安元年 · 荆州</span></div>
            <div className="map-legend" aria-label="势力图例">
              <span><i style={{ backgroundColor: factionColor['liu-biao'] }} />刘表</span>
              <span><i style={{ backgroundColor: factionColor['cao-cao'] }} />曹操</span>
              <span><i style={{ backgroundColor: factionColor['yuan-shao'] }} />袁绍</span>
              <span><i style={{ backgroundColor: factionColor['zhang-xiu'] }} />张绣</span>
            </div>
            <p className="map-alert" role="status">{message}</p>
          </section>

          <aside className="outliner-panel" aria-label="势力大纲">
            <h2>势力大纲</h2>
            <details className="outliner-group" open>
              <summary>战事与行军 <span>{state.campaigns.length}</span></summary>
              {state.campaigns.length ? state.campaigns.map((campaign) => <p className="outliner-entry" key={campaign.id}>{campaign.fromCityId} → {campaign.targetCityId} · {campaign.remainingDays}日</p>) : <p className="outliner-empty">暂无进行中的战事</p>}
            </details>
            <details className="outliner-group" open>
              <summary>治下城池 <span>{playerCities.length}</span></summary>
              <ul className="outliner-list">{playerCities.map((city) => <li key={city.id}><button type="button" aria-pressed={selectedCity.id === city.id} onClick={() => openCityPanel(city.id)}><span>{city.name}</span><span>{(city.fixedGarrison + city.movableGarrison).toLocaleString()}</span></button></li>)}</ul>
            </details>
            <details className="outliner-group">
              <summary>外交文书 <span>{state.proposals.filter((proposal) => proposal.status === 'pending').length}</span></summary>
              {state.proposals.some((proposal) => proposal.status === 'pending') ? state.proposals.filter((proposal) => proposal.status === 'pending').map((proposal) => {
                const targetName = state.factions.find((faction) => faction.id === proposal.toFactionId)?.name ?? proposal.toFactionId;
                const actionName = proposal.action === 'peace' ? '求和' : proposal.action === 'alliance' ? '结盟' : '联姻';
                return <p className="outliner-entry" key={proposal.id}>{targetName} · {actionName} · 待回应 {proposal.daysRemaining}日 <button type="button" aria-label={`撤回对${targetName}的${actionName}提议`} onClick={() => dispatch({ type: 'withdraw-diplomacy', proposalId: proposal.id })}>撤回</button></p>;
              }) : <p className="outliner-empty">暂无待回应文书</p>}
            </details>
          </aside>
          <aside className="map-inset" aria-label="荆州地图缩略图">
            <div className="map-inset-heading"><span>荆州</span><span>建安元年</span></div>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="荆州城池分布">
              <path className="map-inset-river" d="M3 66 C18 63 22 71 34 68 S54 62 66 69 S83 78 98 72" />
              <path className="map-inset-river" d="M36 14 C39 24 34 32 40 41 S45 54 39 64" />
              {liubiao196Roads.map(([from, to]) => {
                const start = state.cities.find((city) => city.id === from)!;
                const end = state.cities.find((city) => city.id === to)!;
                return <line key={`${from}-${to}`} className="map-inset-road" x1={start.x} y1={start.y} x2={end.x} y2={end.y} />;
              })}
              {state.cities.map((city) => <circle key={city.id} className={city.id === selectedCity.id ? 'map-inset-city is-selected' : 'map-inset-city'} cx={city.x} cy={city.y} r={city.id === selectedCity.id ? 2.6 : 1.8} fill={factionColor[city.ownerFactionId]} />)}
            </svg>
          </aside>
        {panelMode && <section key={`${panelMode}-${panelMode === 'city' ? selectedCity.id : selectedFaction.id}`} className={`city-province-panel object-panel ${panelMode === 'city' ? 'is-city-view' : 'is-country-view'}`} role="dialog" aria-modal="false" aria-label={panelMode === 'city' ? `${selectedCity.name}城市详情` : `${selectedFaction.name}势力详情`}>
          <header className="city-province-header">
            <div>
              {panelMode === 'city' ? <><div className="province-heading"><span>城市详情</span><span>{selectedCity.region === 'Jingzhou' ? '荆州' : selectedCity.region === 'Yuzhou' ? '豫州' : selectedCity.region === 'Yanzhou' ? '兖州' : '冀州'}</span></div><h2>{selectedCity.name}</h2><button className="province-owner province-owner-link" type="button" onClick={() => openFactionPanel(selectedCity.ownerFactionId)} title="查看所属势力"><i style={{ backgroundColor: factionColor[selectedCity.ownerFactionId] }} />{selectedOwner?.name ?? selectedCity.ownerFactionId}</button></> : <><div className="province-heading"><span>势力详情</span><span>汉末群雄</span></div><h2>{selectedFaction.name}</h2><p className="province-owner"><i style={{ backgroundColor: factionColor[selectedFaction.id] }} />{selectedFaction.doctrine === 'wangdao' ? '王道' : selectedFaction.doctrine === 'badao' ? '霸道' : selectedFaction.doctrine === 'wodao' ? '我道' : '地方势力'}</p></>}
            </div>
            <button className="city-province-close" type="button" aria-label={panelMode === 'city' ? '关闭城市详情' : '关闭势力详情'} onClick={() => setPanelMode(null)}>×</button>
            <nav className="object-mode-switcher" aria-label="详情面板模式">
              <button type="button" aria-pressed={panelMode === 'city'} className={panelMode === 'city' ? 'is-active' : ''} onClick={() => openCityPanel(selectedCity.id)}>城市</button>
              <button type="button" aria-pressed={panelMode === 'faction'} className={panelMode === 'faction' ? 'is-active' : ''} onClick={() => openFactionPanel()}>势力</button>
            </nav>
          </header>
          {panelMode === 'city' ? <div className="city-province-body">
            <dl className="province-ledger">
              <div><dt>守军</dt><dd>{(selectedCity.fixedGarrison + selectedCity.movableGarrison).toLocaleString()}</dd></div>
              <div><dt>城防</dt><dd>{selectedCity.fort}</dd></div>
              <div><dt>人口</dt><dd>{selectedCity.population.toLocaleString()}</dd></div>
              <div><dt>土地</dt><dd>{selectedCity.land}</dd></div>
            </dl>
            <div className="city-province-yields"><span>预计税收 <strong>{selectedCityYields.gold}</strong> 金 / 月</span><span>粮草产出 <strong>{selectedCityYields.food}</strong> / 月</span></div>
            <details className="panel-group" open><summary>驻守人物 <span>{selectedCityOfficers.length}</span></summary>
              {selectedCityOfficers.length ? <ul className="city-officer-list">{selectedCityOfficers.map((person) => <li key={person.id}><strong>{person.name}</strong><span>统 {person.leadership} · 政 {person.politics} · 忠 {person.loyalty}</span></li>)}</ul> : <p className="city-province-note">暂无驻守人物。</p>}
            </details>
            {selectedCity.ownerFactionId === player.id && <>
              <details className="panel-group"><summary>内政 <span>征兵 · 任命</span></summary>
                <form className="panel-form" onSubmit={(event) => {
                  event.preventDefault();
                  const values = new FormData(event.currentTarget);
                  dispatch({ type: 'recruit', factionId: player.id, cityId: selectedCity.id, infantry: Number(values.get('infantry')), cavalry: Number(values.get('cavalry')), officerId: String(values.get('officer')) });
                }}>
                  <strong>征兵</strong><label>步军 <input name="infantry" type="number" min="0" step="1" defaultValue="600" required /></label>
                  <label>马军 <input name="cavalry" type="number" min="0" step="1" defaultValue="0" required /></label>
                  <label>执行人物 <select name="officer">{playerPersons.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
                  <button className="province-action" type="submit">确认征兵</button>
                </form>
                <form className="panel-form" onSubmit={(event) => {
                  event.preventDefault();
                  dispatch({ type: 'appoint', factionId: player.id, cityId: selectedCity.id, personId: String(new FormData(event.currentTarget).get('person')), office: 'administrator' });
                }}>
                  <strong>任命太守</strong><label>人物 <select name="person">{playerPersons.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
                  <button className="province-action" type="submit">确认任命</button>
                </form>
              </details>
              <details className="panel-group"><summary>军事 <span>出征编组</span></summary>
                {selectedCity.movableGarrison > 0 && playerPersons.length > 0 && <form className="panel-form" onSubmit={(event) => {
                  event.preventDefault();
                  const values = new FormData(event.currentTarget);
                  const infantry = Number(values.get('infantry'));
                  const cavalry = Number(values.get('cavalry'));
                  const navy = Number(values.get('navy'));
                  const food = Number(values.get('food'));
                  if (infantry + cavalry + navy === 0 || infantry + cavalry + navy > selectedCity.movableGarrison || food < infantry + cavalry + navy) {
                    setMessage('出征兵力或粮草不足，请调整编组。');
                    return;
                  }
                  setCampaignDraft({ fromCityId: selectedCity.id, commanderId: String(values.get('commander')), deputyId: String(values.get('deputy')), infantry, cavalry, navy, food });
                  setMessage(`已从${selectedCity.name}编组，请在地图上选择相邻敌方城市。`);
                }}>
                  <strong>出征 · 可调守军 {selectedCity.movableGarrison.toLocaleString()}</strong>
                  <label>主将 <select name="commander">{playerPersons.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
                  <label>副将 <select name="deputy" defaultValue={playerPersons[1]?.id ?? playerPersons[0].id}>{playerPersons.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
                  <label>步军 <input name="infantry" type="number" min="0" max={selectedCity.movableGarrison} step="1" defaultValue={Math.min(600, selectedCity.movableGarrison)} required /></label>
                  <label>马军 <input name="cavalry" type="number" min="0" max={selectedCity.movableGarrison} step="1" defaultValue="0" required /></label>
                  <label>水军 <input name="navy" type="number" min="0" step="1" defaultValue="0" required /></label>
                  <label>粮草 <input name="food" type="number" min="1" step="1" defaultValue={Math.min(600, selectedCity.movableGarrison)} required /></label>
                  <button className="province-action" type="submit">编组并选择地图目标</button>
                </form>}
                {campaignDraft && <button className="province-action" type="button" onClick={() => setCampaignDraft(null)}>取消编组</button>}
              </details>
            </>}
          </div> : <div className="city-province-body faction-province-body">
            <div className="faction-panel-summary"><div><span>治下城池</span><strong>{factionCities.length}</strong></div><div><span>军队</span><strong>{factionArmies.length}</strong></div><div><span>人物</span><strong>{factionPersons.length}</strong></div></div>
            <details className="panel-group" open><summary>势力概览</summary><dl className="province-ledger"><div><dt>黄金</dt><dd>{selectedFaction.resources.gold.toLocaleString()}</dd></div><div><dt>粮草</dt><dd>{selectedFaction.resources.food.toLocaleString()}</dd></div>{selectedFaction.id === player.id && <div><dt>官制品级</dt><dd>{state.court.rank}</dd></div>}</dl></details>
            <details className="panel-group" open><summary>人物与官职 <span>{factionPersons.length}</span></summary><ul className="faction-person-list">{factionPersons.map((person) => <li key={person.id}><strong>{person.name}</strong><span>{state.cities.find((city) => city.id === person.cityId)?.name ?? '在野'} · 忠 {person.loyalty}</span></li>)}</ul></details>
            <details className="panel-group"><summary>外交 <span>{selectedFaction.id === player.id ? '选择势力' : selectedFaction.name}</span></summary>
              {selectedFaction.id === player.id ? <div className="panel-target-list">{state.factions.filter((faction) => faction.id !== player.id).map((faction) => <button type="button" key={faction.id} onClick={() => openFactionPanel(faction.id)}><i style={{ backgroundColor: factionColor[faction.id] }} />{faction.name}<span aria-hidden="true">›</span></button>)}</div> : <>
                {(['peace', 'alliance', 'marriage'] as const).map((action) => <button className="province-action" key={action} type="button" onClick={() => dispatch({ type: 'propose-diplomacy', fromFactionId: player.id, toFactionId: selectedFaction.id, action })}>{action === 'peace' ? '提出求和' : action === 'alliance' ? '提出结盟' : '提出联姻'}</button>)}
              </>}
            </details>
          </div>}
        </section>}
        </div>
        {visibleNotification && <section className="command-modal" role="dialog" aria-modal="true" aria-label="事件通知"><div className="command-modal-body"><h2>{visibleNotification.title}</h2><button type="button" onClick={() => {
          setRunning(false);
          dispatch({ type: 'acknowledge-notification', notificationId: visibleNotification.id });
        }}>确认</button></div></section>}
      </div>
    </main>
  );
}