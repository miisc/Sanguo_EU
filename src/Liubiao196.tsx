import { useEffect, useState } from 'react';
import {
  applyLiubiao196Command,
  createLiubiao196State,
  deserializeLiubiao196State,
  getLiubiao196CityYields,
  getLiubiao196CityMonthlyPopulationGrowthRate,
  getLiubiao196CityPublicOrder,
  liubiao196Roads,
  liubiao196MaxMobilizedPopulationPercent,
  planLiubiao196Recruitment,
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
const liubiao196Territories = [
  { cityId: 'xiangyang', points: [[10, 65.9], [10, 44.5], [30.2, 54.6], [26.4, 61.2]] },
  { cityId: 'xinye', points: [[40, 48.2], [40, 49.8], [30.2, 54.6], [10, 44.5], [10, 28.2]] },
  { cityId: 'wancheng', points: [[10, 8], [40, 8], [40, 48.2], [10, 28.2]] },
  { cityId: 'jiangling', points: [[10, 78.3], [10, 65.9], [26.4, 61.2], [30.9, 75.7], [18.6, 81]] },
  { cityId: 'jiangxia', points: [[40, 49.8], [40, 78.4], [30.9, 75.7], [26.4, 61.2], [30.2, 54.6]] },
  { cityId: 'changsha', points: [[40, 78.4], [40, 100], [26.7, 100], [18.6, 81], [30.9, 75.7]] },
  { cityId: 'wuling', points: [[26.7, 100], [10, 100], [10, 78.3], [18.6, 81]] }
] as const;

function getFactionBorders(cityOwners: Readonly<Record<string, string>>) {
  const borders: { key: string; path: string }[] = [];
  const samePoint = (a: readonly number[], b: readonly number[]) => a[0] === b[0] && a[1] === b[1];
  for (let first = 0; first < liubiao196Territories.length; first += 1) {
    for (let second = first + 1; second < liubiao196Territories.length; second += 1) {
      const firstTerritory = liubiao196Territories[first];
      const secondTerritory = liubiao196Territories[second];
      if (cityOwners[firstTerritory.cityId] === cityOwners[secondTerritory.cityId]) continue;
      for (let edge = 0; edge < firstTerritory.points.length; edge += 1) {
        const start = firstTerritory.points[edge];
        const end = firstTerritory.points[(edge + 1) % firstTerritory.points.length];
        const sharesEdge = secondTerritory.points.some((point, index) => (
          samePoint(start, point) && samePoint(end, secondTerritory.points[(index + 1) % secondTerritory.points.length])
        ) || (
          samePoint(start, secondTerritory.points[(index + 1) % secondTerritory.points.length]) && samePoint(end, point)
        ));
        if (sharesEdge) borders.push({ key: `${firstTerritory.cityId}-${secondTerritory.cityId}`, path: `M${start[0]} ${start[1]} L${end[0]} ${end[1]}` });
      }
    }
  }
  return borders;
}

export default function Liubiao196() {
  const [state, setState] = useState<Liubiao196State>(() => createLiubiao196State(seed));
  const [selectedCityId, setSelectedCityId] = useState('xiangyang');
  const [selectedFactionId, setSelectedFactionId] = useState('liu-biao');
  const [panelMode, setPanelMode] = useState<'city' | 'faction' | null>(null);
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [mapZoom, setMapZoom] = useState(1);
  const [mapPan, setMapPan] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const [message, setMessage] = useState('请选择城市，开始经营荆州。');
  const [campaignDraft, setCampaignDraft] = useState<{ fromCityId: string; commanderId: string; deputyId: string; infantry: number; cavalry: number; navy: number; food: number } | null>(null);
  const [recruitment, setRecruitment] = useState({ cityId: 'xiangyang', infantry: 600, cavalry: 0 });
  const [isMusterModalOpen, setIsMusterModalOpen] = useState(false);
  const [musterOrder, setMusterOrder] = useState({ ratioPercent: 2, cavalrySharePercent: 0 });
  const [excludedMusterCityIds, setExcludedMusterCityIds] = useState<string[]>([]);

  const dispatch = (command: Liubiao196Command) => {
    try {
      setState(applyLiubiao196Command(state, command));
      setMessage('命令已执行。');
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message.replace('Liubiao 196 command failed: ', '操作失败：') : '操作失败。');
      return false;
    }
  };

  const hasBlockingNotification = state.notifications.some((notification) => notification.pause);
  useEffect(() => {
    if (hasBlockingNotification) setRunning(false);
  }, [hasBlockingNotification]);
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
  const musterIncludedCityIds = playerCities.filter((city) => !excludedMusterCityIds.includes(city.id)).map((city) => city.id);
  const musterMaxRatio = liubiao196MaxMobilizedPopulationPercent;
  const musterAllocations = planLiubiao196Recruitment(state, player.id, musterOrder.ratioPercent, musterIncludedCityIds, musterOrder.cavalrySharePercent);
  const musterAllocationByCity = new Map(musterAllocations.map((allocation) => [allocation.cityId, allocation]));
  const musterPlannedInfantry = musterAllocations.reduce((total, allocation) => total + allocation.infantry, 0);
  const musterPlannedCavalry = musterAllocations.reduce((total, allocation) => total + allocation.cavalry, 0);
  const musterCost = musterPlannedInfantry + musterPlannedCavalry * 3;
  const musterValid = musterPlannedInfantry + musterPlannedCavalry > 0 && musterCost <= player.resources.gold && musterCost <= player.resources.food;
  const playerPersons = state.persons.filter((person) => person.factionId === player.id);
  const factionCities = state.cities.filter((city) => city.ownerFactionId === selectedFaction.id);
  const factionPersons = state.persons.filter((person) => person.factionId === selectedFaction.id);
  const factionArmies = state.armies.filter((army) => army.factionId === selectedFaction.id);
  const visibleNotification = state.notifications[0];
  const changeMapZoom = (delta: number) => setMapZoom((zoom) => Math.min(maxMapZoom, Math.max(minMapZoom, Math.round((zoom + delta) * 100) / 100)));
  const selectCity = (cityId: string) => {
    setSelectedCityId(cityId);
    setRecruitment({ cityId, infantry: 600, cavalry: 0 });
    setPanelMode('city');
  };
  const openFactionPanel = (factionId = player.id) => { setSelectedFactionId(factionId); setPanelMode('faction'); };
  const selectedCityOfficers = state.persons.filter((person) => person.cityId === selectedCity.id);
  const recruitmentForSelectedCity = recruitment.cityId === selectedCity.id ? recruitment : { cityId: selectedCity.id, infantry: 600, cavalry: 0 };
  const recruitmentTotal = recruitmentForSelectedCity.infantry + recruitmentForSelectedCity.cavalry;
  const recruitmentCost = recruitmentForSelectedCity.infantry + recruitmentForSelectedCity.cavalry * 3;
  const recruitmentCapacity = Math.max(0, Math.floor(selectedCity.population * (liubiao196MaxMobilizedPopulationPercent - selectedCity.mobilizedPopulationPercent) / 100 + 1e-8));
  const projectedMobilizedPopulationPercent = selectedCity.mobilizedPopulationPercent + recruitmentTotal / selectedCity.population * 100;
  const projectedCityState = { mobilizedPopulationPercent: projectedMobilizedPopulationPercent };
  const recruitmentValid = recruitmentTotal > 0 && recruitmentTotal <= recruitmentCapacity
    && player.resources.gold >= recruitmentCost && player.resources.food >= recruitmentCost;
  const cityOwners = Object.fromEntries(state.cities.map((city) => [city.id, city.ownerFactionId]));
  const territoryFactionIds = [...new Set(state.cities.map((city) => city.ownerFactionId))];
  const factionBorders = getFactionBorders(cityOwners);
  const campaignMarkers = state.campaigns.map((campaign) => {
    const origin = state.cities.find((city) => city.id === campaign.fromCityId)!;
    const target = state.cities.find((city) => city.id === campaign.targetCityId)!;
    const road = liubiao196Roads.find(([from, to]) => from === origin.id && to === target.id || from === target.id && to === origin.id)!;
    const commander = state.persons.find((person) => person.id === campaign.commanderId)!;
    const owner = state.factions.find((faction) => faction.id === campaign.factionId)!;
    const progress = Math.min(1, Math.max(0, (road[2] - campaign.remainingDays) / road[2]));
    return {
      id: campaign.id,
      owner,
      commander,
      origin,
      target,
      troops: campaign.infantry + campaign.cavalry + campaign.navy,
      remainingDays: campaign.remainingDays,
      x: origin.x + (target.x - origin.x) * progress,
      y: origin.y + (target.y - origin.y) * progress
    };
  });
  const campaignTargetPreviews = campaignDraft ? state.cities.flatMap((target) => {
    const source = state.cities.find((city) => city.id === campaignDraft.fromCityId);
    const road = liubiao196Roads.find(([from, to]) => (from === campaignDraft.fromCityId && to === target.id) || (to === campaignDraft.fromCityId && from === target.id));
    if (!source || !road || target.ownerFactionId === player.id) return [];
    const troops = campaignDraft.infantry + campaignDraft.cavalry + campaignDraft.navy;
    const commander = state.persons.find((person) => person.id === campaignDraft.commanderId);
    const attack = Math.floor(troops * (1 + (commander?.leadership ?? 0) / 100));
    const defense = target.fixedGarrison + target.movableGarrison + Math.floor(target.fixedGarrison * target.fort / 100);
    return [{ city: target, days: road[2], troops, attack, defense, expectedWin: attack >= defense }];
  }) : [];
  const selectMapCity = (cityId: string) => {
    if (!campaignDraft) { selectCity(cityId); return; }
    const source = state.cities.find((city) => city.id === campaignDraft.fromCityId);
    const target = state.cities.find((city) => city.id === cityId);
    if (!source || !target || target.ownerFactionId === player.id || !liubiao196Roads.some(([from, to]) => from === source.id && to === target.id || to === source.id && from === target.id)) {
      setMessage('请选择与出发城市相邻的敌方城市，或取消出征编组。');
      return;
    }
    dispatch({ type: 'launch-campaign', factionId: player.id, ...campaignDraft, targetCityId: cityId });
    setCampaignDraft(null);
    selectCity(cityId);
  };

  const save = (slot: number) => {
    try {
      window.localStorage.setItem(storageKey(slot), serializeLiubiao196State(state));
      setMessage(`已保存至槽位 ${slot}。`);
    } catch (error) { setMessage(`保存失败：${error instanceof Error ? error.message : '未知错误'}`); }
  };
  const load = (slot: number) => {
    try {
      const saved = window.localStorage.getItem(storageKey(slot));
      if (!saved) { setMessage(`槽位 ${slot} 为空。`); return; }
      setState(deserializeLiubiao196State(saved));
      setRunning(false);
      setMessage(`已读取槽位 ${slot}。`);
    } catch (error) { setMessage(`读取失败：${error instanceof Error ? error.message : '未知错误'}`); }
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
            <div className={`ambition-status${state.ambition.status === 'completed' ? ' is-completed' : ''}`} data-testid="ambition-status">
              <dt>野望 · {state.ambition.title}</dt><dd>{state.ambition.status === 'completed' ? '已达成' : `${playerCities.length}/${state.cities.length}城`}</dd>
            </div>
          </dl>
          <div className="topbar-tools">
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

        <div className="hud-body liubiao196-body">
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
              <svg className="atlas-map" viewBox="10 0 30 100" preserveAspectRatio="none" role="img" aria-label="荆州势力地图">
                <g className="atlas-provinces" aria-label="势力控制区域">
                  {territoryFactionIds.map((factionId) => <path className="atlas-territory-region" key={factionId} data-faction={factionId}
                    style={{ '--faction-color': factionColor[factionId] } as React.CSSProperties}
                    d={liubiao196Territories.filter(({ cityId }) => cityOwners[cityId] === factionId)
                      .map(({ points }) => `M${points.map(([x, y]) => `${x} ${y}`).join(' L')} Z`).join(' ')} />)}
                  <g className="atlas-faction-borders" aria-hidden="true">
                    {factionBorders.map(({ key, path }) => <path key={key} className="atlas-faction-border" d={path} />)}
                  </g>
                </g>
                <path className="atlas-river" d="M10 66 C14 63 17 71 21 68 S29 62 33 69 S37 78 40 72" />
                <path className="atlas-river atlas-river-small" d="M22 14 C25 24 21 32 25 41 S29 54 24 64" />
                <path className="atlas-river-glint" d="M10 66 C14 63 17 71 21 68 S29 62 33 69 S37 78 40 72" />
                <path className="atlas-river-glint atlas-river-small-glint" d="M22 14 C25 24 21 32 25 41 S29 54 24 64" />
                {liubiao196Roads.map(([from, to]) => {
                  const start = state.cities.find((city) => city.id === from)!;
                  const end = state.cities.find((city) => city.id === to)!;
                  return <g key={`${from}-${to}`}><line className="atlas-road-halo" x1={start.x} y1={start.y} x2={end.x} y2={end.y} /><line className="atlas-road" x1={start.x} y1={start.y} x2={end.x} y2={end.y} /></g>;
                })}
              </svg>
              {state.cities.map((city) => {
                const targetPreview = campaignTargetPreviews.find((preview) => preview.city.id === city.id);
                const unavailableDuringDraft = Boolean(campaignDraft && !targetPreview);
                return <button
                key={city.id} type="button" disabled={unavailableDuringDraft} className={`liubiao-city ${city.id === selectedCity.id ? 'is-selected' : ''}${targetPreview ? ' is-campaign-target' : ''}`}
                style={{ left: `${((city.x - 10) / 30) * 100}%`, top: `${city.y}%`, '--faction-color': factionColor[city.ownerFactionId] } as React.CSSProperties}
                aria-label={city.name} aria-pressed={city.id === selectedCity.id} title={targetPreview
                  ? `${city.name} · ${targetPreview.days}日行军 · 我方战力 ${targetPreview.attack} / 敌方守军 ${targetPreview.defense} · ${targetPreview.expectedWin ? '按当前规则预计胜利' : '按当前规则预计失败'}`
                  : `${city.name} · ${state.factions.find((faction) => faction.id === city.ownerFactionId)?.name ?? city.ownerFactionId}`}
                onClick={() => selectMapCity(city.id)}><span className="city-marker" aria-hidden="true" />{city.name}</button>;
              })}
              {campaignMarkers.map((army) => <div
                className="campaign-army-marker"
                key={army.id}
                data-testid="campaign-army-marker"
                role="img"
                aria-label={`${army.owner.name}军，${army.commander.name}领军，${army.origin.name}至${army.target.name}，剩余${army.remainingDays}日`}
                style={{ left: `${((army.x - 10) / 30) * 100}%`, top: `${army.y}%`, '--faction-color': factionColor[army.owner.id] } as React.CSSProperties}
              ><span className="campaign-army-banner" aria-hidden="true">军</span><span className="campaign-army-label">{army.commander.name} · {army.troops.toLocaleString()}</span></div>)}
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
            <p className={`map-alert${campaignDraft ? ' is-targeting' : ''}`} role="status">{campaignDraft ? <>
              <strong>{state.cities.find((city) => city.id === campaignDraft.fromCityId)?.name}出征编组</strong>
              <span>兵力 {(campaignDraft.infantry + campaignDraft.cavalry + campaignDraft.navy).toLocaleString()} · 粮草 {campaignDraft.food.toLocaleString()}</span>
              <span>可选目标：{campaignTargetPreviews.length ? campaignTargetPreviews.map((preview) => `${preview.city.name}（${preview.days}日，战力 ${preview.attack}/${preview.defense}，${preview.expectedWin ? '预计胜利' : '预计失败'}）`).join('、') : '无相邻敌城'}</span>
              <button type="button" onClick={() => { setCampaignDraft(null); setMessage('已取消出征编组。'); }}>取消出征</button>
            </> : message}</p>
          </section>

          {panelMode && <section key={`${panelMode}-${panelMode === 'city' ? selectedCity.id : selectedFaction.id}`} className={`city-province-panel object-panel ${panelMode === 'city' ? 'is-city-view' : 'is-country-view'}`} role="dialog" aria-modal="false" aria-label={panelMode === 'city' ? `${selectedCity.name}城市详情` : `${selectedFaction.name}势力详情`}>
            <header className="city-province-header">
              <div>
                {panelMode === 'city' ? <><div className="province-heading"><span>城市详情</span><span>{selectedCity.region === 'Jingzhou' ? '荆州' : selectedCity.region === 'Yuzhou' ? '豫州' : selectedCity.region === 'Yanzhou' ? '兖州' : '冀州'}</span></div><h2>{selectedCity.name}</h2><button className="province-owner province-owner-link" type="button" onClick={() => openFactionPanel(selectedCity.ownerFactionId)} title="查看所属势力"><i style={{ backgroundColor: factionColor[selectedCity.ownerFactionId] }} />{selectedOwner?.name ?? selectedCity.ownerFactionId}</button></> : <><div className="province-heading"><span>势力详情</span><span>汉末群雄</span></div><h2>{selectedFaction.name}</h2><p className="province-owner"><i style={{ backgroundColor: factionColor[selectedFaction.id] }} />{selectedFaction.doctrine === 'wangdao' ? '王道' : selectedFaction.doctrine === 'badao' ? '霸道' : selectedFaction.doctrine === 'wodao' ? '我道' : '地方势力'}</p></>}
              </div>
              <button className="city-province-close" type="button" aria-label={panelMode === 'city' ? '关闭城市详情' : '关闭势力详情'} onClick={() => setPanelMode(null)}>×</button>
              <nav className="object-mode-switcher" aria-label="详情面板模式">
                <button type="button" aria-pressed={panelMode === 'city'} className={panelMode === 'city' ? 'is-active' : ''} onClick={() => selectCity(selectedCity.id)}>城市</button>
                <button type="button" aria-pressed={panelMode === 'faction'} className={panelMode === 'faction' ? 'is-active' : ''} onClick={() => openFactionPanel()}>势力</button>
              </nav>
            </header>
            {panelMode === 'city' ? <div className="city-province-body">
              <dl className="province-ledger">
                <div><dt>守军</dt><dd>{(selectedCity.fixedGarrison + selectedCity.movableGarrison).toLocaleString()}</dd></div>
                <div><dt>城防</dt><dd>{selectedCity.fort}</dd></div>
                <div><dt>人口</dt><dd>{selectedCity.population.toLocaleString()}</dd></div>
                <div><dt>土地</dt><dd>{selectedCity.land}</dd></div>
                <div><dt>治安</dt><dd>{getLiubiao196CityPublicOrder(selectedCity)}</dd></div>
                <div><dt>人口月增长</dt><dd>{getLiubiao196CityMonthlyPopulationGrowthRate(selectedCity).toFixed(2)}%</dd></div>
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
                    <strong>征兵</strong><label>步军 <input name="infantry" type="number" min="0" step="1" value={recruitmentForSelectedCity.infantry} onChange={(event) => setRecruitment({ ...recruitmentForSelectedCity, infantry: Number(event.target.value) || 0 })} required /></label>
                    <label>马军 <input name="cavalry" type="number" min="0" step="1" value={recruitmentForSelectedCity.cavalry} onChange={(event) => setRecruitment({ ...recruitmentForSelectedCity, cavalry: Number(event.target.value) || 0 })} required /></label>
                    <p className={`recruit-preview${recruitmentValid ? '' : ' has-error'}`} role="status">
                      累计动员 {selectedCity.mobilizedPopulationPercent.toFixed(1)}% / 上限 {liubiao196MaxMobilizedPopulationPercent}% · 可再征 {Math.max(0, liubiao196MaxMobilizedPopulationPercent - selectedCity.mobilizedPopulationPercent).toFixed(1)}%（{recruitmentCapacity.toLocaleString()}人）
                      <span>本次将动员至 {projectedMobilizedPopulationPercent.toFixed(1)}%：治安 {getLiubiao196CityPublicOrder(selectedCity)} → {getLiubiao196CityPublicOrder(projectedCityState)}，人口月增长 {getLiubiao196CityMonthlyPopulationGrowthRate(selectedCity).toFixed(2)}% → {getLiubiao196CityMonthlyPopulationGrowthRate(projectedCityState).toFixed(2)}%。</span>
                      预计消耗：黄金 {recruitmentCost.toLocaleString()} · 粮草 {recruitmentCost.toLocaleString()}
                      {!recruitmentValid && <span>{recruitmentTotal <= 0 ? '请输入征兵数量。' : recruitmentTotal > recruitmentCapacity ? '超过本城剩余动员上限。' : '黄金或粮草不足。'}</span>}
                    </p>
                    <label>执行人物 <select name="officer">{playerPersons.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
                    <button className="province-action" type="submit" disabled={!recruitmentValid}>确认征兵</button>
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
                  {selectedCity.movableGarrison > 0 && playerPersons.length > 0 ? <form className="panel-form" onSubmit={(event) => {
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
                  </form> : <p className="city-province-note" role="status">{selectedCity.movableGarrison <= 0 ? '当前没有可调动守军，请先在“内政”中征兵后再编组出征。' : '没有可用武将，暂时无法编组出征。'}</p>}
                  {campaignDraft && <button className="province-action" type="button" onClick={() => setCampaignDraft(null)}>取消编组</button>}
                </details>
              </>}
            </div> : <div className="city-province-body faction-province-body">
              <div className="faction-panel-summary"><div><span>治下城池</span><strong>{factionCities.length}</strong></div><div><span>军队</span><strong>{factionArmies.length}</strong></div><div><span>人物</span><strong>{factionPersons.length}</strong></div></div>
              {selectedFaction.id === player.id && <button className="province-action muster-order-open" type="button" onClick={() => setIsMusterModalOpen(true)}>
                颁布全境征兵令 <span>目标比例 {musterOrder.ratioPercent}% · 上限 {liubiao196MaxMobilizedPopulationPercent}%</span>
              </button>}
              <details className="panel-group" open><summary>势力概览</summary><dl className="province-ledger"><div><dt>黄金</dt><dd>{selectedFaction.resources.gold.toLocaleString()}</dd></div><div><dt>粮草</dt><dd>{selectedFaction.resources.food.toLocaleString()}</dd></div>{selectedFaction.id === player.id && <div><dt>官制品级</dt><dd>{state.court.rank}</dd></div>}</dl></details>
              <details className="panel-group" open><summary>人物与官职 <span>{factionPersons.length}</span></summary><ul className="faction-person-list">{factionPersons.map((person) => <li key={person.id}><strong>{person.name}</strong><span>{state.cities.find((city) => city.id === person.cityId)?.name ?? '在野'} · 忠 {person.loyalty}</span></li>)}</ul></details>
              <details className="panel-group"><summary>外交 <span>{selectedFaction.id === player.id ? '选择势力' : selectedFaction.name}</span></summary>
                {selectedFaction.id === player.id ? <div className="panel-target-list">{state.factions.filter((faction) => faction.id !== player.id).map((faction) => <button type="button" key={faction.id} onClick={() => openFactionPanel(faction.id)}><i style={{ backgroundColor: factionColor[faction.id] }} />{faction.name}<span aria-hidden="true">›</span></button>)}</div> : <>
                  {(['peace', 'alliance', 'marriage'] as const).map((action) => <button className="province-action" key={action} type="button" onClick={() => dispatch({ type: 'propose-diplomacy', fromFactionId: player.id, toFactionId: selectedFaction.id, action })}>{action === 'peace' ? '提出求和' : action === 'alliance' ? '提出结盟' : '提出联姻'}</button>)}
                </>}
              </details>
            </div>}
          </section>
          }
          <aside className="outliner-panel" aria-label="势力大纲">
            <h2>势力大纲</h2>
            <details className="outliner-group" open>
              <summary>战事与行军 <span>{state.campaigns.length}</span></summary>
              {state.campaigns.length ? state.campaigns.map((campaign) => <p className="outliner-entry" key={campaign.id}>{campaign.fromCityId} → {campaign.targetCityId} · {campaign.remainingDays}日</p>) : <p className="outliner-empty">暂无进行中的战事</p>}
            </details>
            <details className="outliner-group">
              <summary>外交文书 <span>{state.proposals.filter((proposal) => proposal.status === 'pending').length}</span></summary>
              {state.proposals.length ? state.proposals.map((proposal) => {
                const incoming = proposal.toFactionId === player.id;
                const otherFactionId = incoming ? proposal.fromFactionId : proposal.toFactionId;
                const otherName = state.factions.find((faction) => faction.id === otherFactionId)?.name ?? otherFactionId;
                const actionName = proposal.action === 'peace' ? '求和' : proposal.action === 'alliance' ? '结盟' : '联姻';
                const statusName = proposal.status === 'pending' ? `${incoming ? '待我方回应' : '待对方回应'} ${proposal.daysRemaining}日`
                  : proposal.status === 'withdrawn' ? '已撤回'
                    : proposal.status === 'expired' ? '已过期'
                      : proposal.status === 'accepted' ? '已接受' : '已拒绝';
                return <div className="outliner-entry" key={proposal.id}>
                  <span>{incoming ? '来自' : '致'}{otherName} · {actionName} · {statusName}</span>
                  {proposal.status === 'pending' && incoming && <>
                    <button type="button" aria-label={`接受${otherName}的${actionName}请求`} onClick={() => dispatch({ type: 'respond-diplomacy', proposalId: proposal.id, response: 'accept' })}>接受</button>
                    <button type="button" aria-label={`拒绝${otherName}的${actionName}请求`} onClick={() => dispatch({ type: 'respond-diplomacy', proposalId: proposal.id, response: 'reject' })}>拒绝</button>
                  </>}
                  {proposal.status === 'pending' && !incoming && <button type="button" aria-label={`撤回对${otherName}的${actionName}提议`} onClick={() => dispatch({ type: 'withdraw-diplomacy', proposalId: proposal.id })}>撤回</button>}
                </div>;
              }) : <p className="outliner-empty">暂无待回应文书</p>}
            </details>
          </aside>
        </div>

        <footer className="controlbar" aria-label="时间与战报">
          <p className="log-ticker" aria-live="polite">{state.log[state.log.length - 1]}</p>
          <details className="log-drop">
            <summary>战报 <span>({state.log.length})</span></summary>
            <ul>{state.log.slice(-8).reverse().map((entry, index) => <li key={`${state.log.length - index}-${entry}`}>{entry}</li>)}</ul>
          </details>
          <div className="time-controls" role="group" aria-label="时间控制">
            <strong className="game-date">建安 {state.date.year}年 {state.date.month}月 {state.date.day}日</strong>
            <span className={`run-state${running ? ' is-running' : ''}`}>{running ? '进行中' : '已暂停'}</span>
            <button className="play-toggle" type="button" aria-pressed={!running} onClick={() => setRunning(false)}>暂停</button>
            <button type="button" aria-pressed={running && speed === 1} onClick={() => { setRunning(true); setSpeed(1); }}>1×</button>
            <button type="button" aria-pressed={running && speed === 2} onClick={() => { setRunning(true); setSpeed(2); }}>2×</button>
          </div>
        </footer>
        {isMusterModalOpen && <div className="command-modal-backdrop" onMouseDown={() => setIsMusterModalOpen(false)}>
          <section className="command-modal muster-order-modal" role="dialog" aria-modal="true" aria-labelledby="muster-modal-title" onMouseDown={(event) => event.stopPropagation()}>
            <header className="command-modal-header">
              <h2 id="muster-modal-title">全境征兵令</h2>
              <button className="modal-close" type="button" aria-label="关闭全境征兵令" onClick={() => setIsMusterModalOpen(false)}>×</button>
            </header>
            <form onSubmit={(event) => {
              event.preventDefault();
              if (dispatch({ type: 'recruit-muster', factionId: player.id, allocations: musterAllocations })) setIsMusterModalOpen(false);
            }}>
              <div className="command-modal-body muster-modal-body">
                <strong>按各城人口比例自动补征至目标</strong>
                <div className="muster-modal-fields">
                  <label>目标征兵比例 <span><input aria-label="征兵比例" type="number" min="0" max={musterMaxRatio} step="0.1" value={musterOrder.ratioPercent} onChange={(event) => setMusterOrder({ ...musterOrder, ratioPercent: Math.min(musterMaxRatio, Math.max(0, Number(event.target.value) || 0)) })} />%</span></label>
                  <label>马军占比 <span><input aria-label="马军占比" type="number" min="0" max="100" step="5" value={musterOrder.cavalrySharePercent} onChange={(event) => setMusterOrder({ ...musterOrder, cavalrySharePercent: Math.min(100, Math.max(0, Number(event.target.value) || 0)) })} />%</span></label>
                </div>
                <p className="recruit-preview">每城累计上限 {liubiao196MaxMobilizedPopulationPercent}%；已达到目标比例的城市不会重复征募。</p>
                <div className="muster-city-list" aria-label="参与征兵分配的城市">
                  {playerCities.map((city) => {
                    const allocation = musterAllocationByCity.get(city.id);
                    const remainingRatio = Math.max(0, liubiao196MaxMobilizedPopulationPercent - city.mobilizedPopulationPercent);
                    const remaining = Math.max(0, Math.floor(city.population * remainingRatio / 100 + 1e-8));
                    const allocationRatio = allocation ? (allocation.infantry + allocation.cavalry) / city.population * 100 : 0;
                    const projectedRatio = city.mobilizedPopulationPercent + allocationRatio;
                    const projectedCity = { mobilizedPopulationPercent: projectedRatio };
                    return <label className="muster-city-option" key={city.id}>
                      <input type="checkbox" aria-label={`将${city.name}纳入征兵分配`} checked={musterIncludedCityIds.includes(city.id)} onChange={() => setExcludedMusterCityIds(excludedMusterCityIds.includes(city.id) ? excludedMusterCityIds.filter((id) => id !== city.id) : [...excludedMusterCityIds, city.id])} />
                      <span>{city.name} · 当前 {city.mobilizedPopulationPercent.toFixed(1)}% · 可征 {remainingRatio.toFixed(1)}%（{remaining.toLocaleString()}人）</span>
                      <span>{allocation ? `步 ${allocation.infantry.toLocaleString()} / 马 ${allocation.cavalry.toLocaleString()} · 治安 ${getLiubiao196CityPublicOrder(projectedCity)} · 增长 ${getLiubiao196CityMonthlyPopulationGrowthRate(projectedCity).toFixed(2)}%` : '不参与'}</span>
                    </label>;
                  })}
                </div>
                <p className={`recruit-preview${musterValid ? '' : ' has-error'}`} role="status">
                  本次预计征募：步军 {musterPlannedInfantry.toLocaleString()}、马军 {musterPlannedCavalry.toLocaleString()}；消耗黄金与粮草各 {musterCost.toLocaleString()}。
                  {musterCost > player.resources.gold || musterCost > player.resources.food ? <span>资源不足，请降低目标比例或马军占比。</span> : null}
                  {musterPlannedInfantry + musterPlannedCavalry === 0 && <span>{musterIncludedCityIds.length === 0 ? '请选择参与城市。' : musterOrder.ratioPercent === 0 ? '请输入大于零的目标比例。' : '所选城市均已达到目标比例。'}</span>}
                </p>
              </div>
              <footer className="command-modal-footer">
                <button type="button" onClick={() => setIsMusterModalOpen(false)}>取消</button>
                <button className="command-confirm" type="submit" disabled={!musterValid}>确认颁布征兵令</button>
              </footer>
            </form>
          </section>
        </div>}
        {visibleNotification && <section className="command-modal" role="dialog" aria-modal="true" aria-label="事件通知"><div className="command-modal-body"><h2>{visibleNotification.title}</h2>
          {visibleNotification.kind === 'diplomacy' && <p className="notification-note">当前版本中，外交回应仅记录处理结果，不改变势力关系。</p>}
          {visibleNotification.kind === 'diplomacy' && state.proposals.find((proposal) => `diplomacy-${proposal.id}` === visibleNotification.id && proposal.status === 'pending' && proposal.toFactionId === player.id) ? (() => {
            const proposal = state.proposals.find((item) => `diplomacy-${item.id}` === visibleNotification.id)!;
            const actionName = proposal.action === 'peace' ? '求和' : proposal.action === 'alliance' ? '结盟' : '联姻';
            return <div className="diplomacy-response-actions">
              <button type="button" onClick={() => { setRunning(false); dispatch({ type: 'respond-diplomacy', proposalId: proposal.id, response: 'accept' }); }}>接受{actionName}</button>
              <button type="button" onClick={() => { setRunning(false); dispatch({ type: 'respond-diplomacy', proposalId: proposal.id, response: 'reject' }); }}>拒绝</button>
              <button type="button" onClick={() => { setRunning(false); dispatch({ type: 'acknowledge-notification', notificationId: visibleNotification.id }); }}>暂缓处理</button>
            </div>;
          })() : <button type="button" onClick={() => {
            setRunning(false);
            dispatch({ type: 'acknowledge-notification', notificationId: visibleNotification.id });
          }}>确认</button>}
        </div></section>}
      </div>
    </main>
  );
}