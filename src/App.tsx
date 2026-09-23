import { useEffect, useRef, useState } from 'react';
import { createInitialState, advanceSimulationStep } from './simulation/core';
import { FixedStepController, type SimulationSpeed } from './simulation/timeController';
import { applyMvpCommand, createMvpState, serializeMvpState, deserializeMvpState, type MvpCommand, type MvpState } from './simulation/mvp';

const stepMs = 250;
const frameMs = 16;
const seed = 196;

const commandNames: Record<MvpCommand['type'], string> = {
  'advance-month': '推进月份', 'move-army': '移动军队', recruit: '招募士兵', govern: '治理城市',
  diplomacy: '外交谈判', 'declare-war': '宣战', battle: '决战', siege: '攻城', peace: '议和', 'external-diplomacy': '对外外交'
};

const cityNames: Record<string, string> = {
  xiangyang: '襄阳', jiangling: '江陵', jiangxia: '江夏', wuling: '武陵', changsha: '长沙',
  shouchun: '寿春', hefei: '合肥', lujiang: '庐江', jianye: '建业', wujun: '吴郡', kuaiji: '会稽', xinye: '新野'
};

function displayLog(entry: string) {
  return entry
    .replace(/^Event:/, '事件：')
    .replace(/^Battle:/, '战斗：')
    .replace(/^Alternate outcome:/, '另一种结局：')
    .replace(/^Historical outcome:/, '历史结局：')
    .replace(/moved to ([a-z-]+)/, (_, cityId: string) => `移动至${cityNames[cityId] ?? cityId}`)
    .replace(/retreat to ([a-z-]+)/, (_, cityId: string) => `撤退至${cityNames[cityId] ?? cityId}`)
    .replace(/captured ([^ ]+) after a siege\./, (_, cityName: string) => `攻城后占领${cityNames[cityName] ?? cityName}。`)
    .replace(/began siege of ([^ ]+)\./, (_, cityName: string) => `开始围攻${cityNames[cityName] ?? cityName}。`)
    .replace(/ strength · /, ' 战力 · ')
    .replace(/ food$/, ' 粮食');
}

function displayError(error: unknown) {
  return error instanceof Error ? `操作失败：${error.message.replace(/MVP command failed: /, '').replace(/Invalid MVP save: /, '')}` : '操作失败，请检查当前条件。';
}

export default function App() {
  const [simulationState, setSimulationState] = useState(() => createInitialState(seed));
  const [mvpState, setMvpState] = useState<MvpState>(() => createMvpState(seed));
  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeed] = useState<SimulationSpeed>(1);
  const [message, setMessage] = useState('准备就绪，请选择一项行动。');
  const [saveText, setSaveText] = useState('');
  const [replay, setReplay] = useState<MvpCommand[]>([]);
  const [selectedCityId, setSelectedCityId] = useState('xiangyang');
  const [isCommandNavCollapsed, setIsCommandNavCollapsed] = useState(false);
  const [collapsedCommandGroups, setCollapsedCommandGroups] = useState<Record<string, boolean>>({});
  const controllerRef = useRef<FixedStepController | null>(null);

  const dispatch = (command: MvpCommand) => {
    try {
      const next = applyMvpCommand(mvpState, command);
      setMvpState(next);
      setReplay((current) => [...current, command]);
      setMessage(`已执行：${commandNames[command.type]}`);
    } catch (error) {
      setMessage(displayError(error));
    }
  };
  const save = () => setSaveText(serializeMvpState(mvpState));
  const load = () => {
    try {
      setMvpState(deserializeMvpState(saveText));
      setMessage('存档已加载。');
    } catch (error) {
      setMessage(displayError(error));
    }
  };
  const replayGame = () => {
    try {
      const finalState = replay.reduce(applyMvpCommand, createMvpState(seed));
      setMvpState(finalState);
      setMessage(`重播完成（${replay.length} 项行动）。`);
    } catch (error) {
      setMessage(displayError(error));
    }
  };
  const toggleCommandGroup = (groupName: string) => {
    setCollapsedCommandGroups((current) => ({ ...current, [groupName]: !current[groupName] }));
  };

  if (controllerRef.current === null) {
    controllerRef.current = new FixedStepController({
      stepMs, speed,
      onStep: () => setSimulationState((current) => advanceSimulationStep(current))
    });
  }
  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return undefined;
    controller.setSpeed(speed);
    if (isRunning) controller.resume(); else controller.pause();
    const intervalId = window.setInterval(() => controller.advance(frameMs), frameMs);
    return () => window.clearInterval(intervalId);
  }, [isRunning, speed]);

  const player = mvpState.factions[0];
  const selectedCity = mvpState.cities.find((item) => item.id === selectedCityId) ?? mvpState.cities[0];
  const selectedCityOwnerName = mvpState.factions.find((item) => item.id === selectedCity.ownerFactionId)?.name ?? selectedCity.ownerFactionId;
  const selectedCityArmies = mvpState.armies.filter((unit) => unit.cityId === selectedCity.id);
  const latestLog = mvpState.log.length ? displayLog(mvpState.log[mvpState.log.length - 1]) : '暂无军情。';
  return (
    <main className="app-shell">
      <div className="hud">
        {/* EU4-style persistent top bar: brand · resource ledger · tools */}
        <header className="topbar" aria-label="势力状态">
          <div className="topbar-brand">
            <h1>三国志：欧陆篇 · 第一阶段</h1>
            <span className="muted">196年春 · 荆州与扬州试玩版</span>
          </div>
          <dl className="topbar-ledger stats">
            <div title="当前势力"><dt>势力</dt><dd>{player.name}</dd></div>
            <div title="黄金"><dt>黄金</dt><dd>{player.resources.gold}</dd></div>
            <div title="粮食"><dt>粮食</dt><dd>{player.resources.food}</dd></div>
            <div title="兵员"><dt>兵员</dt><dd>{player.resources.manpower}</dd></div>
            <div title="名望"><dt>名望</dt><dd>{player.legitimacy}</dd></div>
          </dl>
          <div className="topbar-tools">
            <div className="time-controls">
              <span className="game-date">{mvpState.date.year}年{mvpState.date.month}月</span>
              <span className={`run-state ${isRunning ? 'is-running' : ''}`}>{isRunning ? '运行中' : '已暂停'}</span>
              <button type="button" className="play-toggle" onClick={() => setIsRunning((value) => !value)}>{isRunning ? '暂停' : '继续'}</button>
              <button type="button" aria-pressed={speed === 1} onClick={() => setSpeed(1)}>1倍</button>
              <button type="button" aria-pressed={speed === 4} onClick={() => setSpeed(4)}>4倍</button>
            </div>
            <details className="save-drop">
              <summary>存档</summary>
              <div className="save-menu">
                <div className="save-actions">
                  <button type="button" onClick={save}>保存</button>
                  <button type="button" disabled={!saveText} onClick={load}>加载</button>
                  <button type="button" disabled={!replay.length} onClick={replayGame}>重播（{replay.length}）</button>
                </div>
                <textarea aria-label="存档数据" value={saveText} onChange={(event) => setSaveText(event.target.value)} placeholder="存档数据会显示在这里。" />
              </div>
            </details>
          </div>
        </header>

        <div className={`hud-body${isCommandNavCollapsed ? ' is-command-nav-collapsed' : ''}`}>
          {/* Left: 三国志-style command ledger */}
          <nav className="command-nav" aria-label="指令菜单">
            <div className="command-nav-header">
              {!isCommandNavCollapsed && <h3>行动</h3>}
              <button
                type="button"
                className="nav-toggle"
                aria-label={isCommandNavCollapsed ? '展开指令菜单' : '收起指令菜单'}
                aria-expanded={!isCommandNavCollapsed}
                title={isCommandNavCollapsed ? '展开指令菜单' : '收起指令菜单'}
                onClick={() => setIsCommandNavCollapsed((value) => !value)}
              >
                {isCommandNavCollapsed ? '»' : '«'}
              </button>
            </div>
            {!isCommandNavCollapsed && <>
            <div className="action-group">
              <h4><button type="button" aria-expanded={!collapsedCommandGroups.internal} onClick={() => toggleCommandGroup('internal')}>内政<span aria-hidden="true">{collapsedCommandGroups.internal ? '＋' : '－'}</span></button></h4>
              {!collapsedCommandGroups.internal && <div className="action-list">
                <button type="button" onClick={() => dispatch({ type: 'recruit', factionId: 'liu-biao', cityId: 'xiangyang', amount: 5 })}>招募 5 名士兵</button>
                <button type="button" onClick={() => dispatch({ type: 'govern', factionId: 'liu-biao', cityId: 'xiangyang', amount: 1 })}>治理襄阳</button>
              </div>}
            </div>
            <div className="action-group">
              <h4><button type="button" aria-expanded={!collapsedCommandGroups.military} onClick={() => toggleCommandGroup('military')}>军事<span aria-hidden="true">{collapsedCommandGroups.military ? '＋' : '－'}</span></button></h4>
              {!collapsedCommandGroups.military && <div className="action-list">
                <button type="button" onClick={() => dispatch({ type: 'move-army', armyId: 'liu-biao-army', toCityId: 'jiangling' })}>移动至江陵</button>
                <button type="button" onClick={() => dispatch({ type: 'move-army', armyId: 'liu-biao-army', toCityId: 'xinye' })}>移动至新野</button>
                <button type="button" onClick={() => dispatch({ type: 'battle', attackerArmyId: 'liu-biao-army', defenderArmyId: 'yuan-shu-army' })}>进行决战</button>
                <button type="button" onClick={() => dispatch({ type: 'siege', armyId: 'liu-biao-army', cityId: 'shouchun' })}>开始攻城</button>
              </div>}
            </div>
            <div className="action-group">
              <h4><button type="button" aria-expanded={!collapsedCommandGroups.diplomacy} onClick={() => toggleCommandGroup('diplomacy')}>外交<span aria-hidden="true">{collapsedCommandGroups.diplomacy ? '＋' : '－'}</span></button></h4>
              {!collapsedCommandGroups.diplomacy && <div className="action-list">
                <button type="button" onClick={() => dispatch({ type: 'diplomacy', factionId: 'liu-biao', targetFactionId: 'yuan-shu', action: 'truce' })}>请求停战</button>
                <button type="button" onClick={() => dispatch({ type: 'declare-war', factionId: 'liu-biao', targetFactionId: 'yuan-shu' })}>宣战</button>
                <button type="button" onClick={() => dispatch({ type: 'peace', factionId: 'liu-biao', targetFactionId: 'yuan-shu' })}>缔结和平</button>
                <button type="button" onClick={() => dispatch({ type: 'external-diplomacy', factionId: 'liu-biao', externalId: 'cao-cao', action: 'tribute' })}>向曹操进贡</button>
              </div>}
            </div>
            </>}
          </nav>

          {/* Center: map takes the visual focus */}
          <section className="map-stage" aria-label="战略地图">
            <svg viewBox="0 0 100 90" role="img" aria-label="荆州与扬州地图" preserveAspectRatio="xMidYMid meet">
              {mvpState.map.roads.map((road) => { const from = mvpState.cities.find((item) => item.id === road.from)!; const to = mvpState.cities.find((item) => item.id === road.to)!; return <line key={road.id} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className={road.terrain === 'water' ? 'water-road' : 'land-road'} />; })}
              {mvpState.cities.map((item) => <g
                key={item.id}
                className="city-node"
                role="button"
                tabIndex={0}
                aria-label={`查看${item.name}信息`}
                onClick={() => setSelectedCityId(item.id)}
                onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedCityId(item.id); } }}
              ><circle cx={item.x} cy={item.y} r="2.7" className={`city city-${item.ownerFactionId}${item.id === selectedCityId ? ' city-selected' : ''}`} /><text x={item.x + 3} y={item.y + 1}>{item.name}</text></g>)}
              {mvpState.armies.map((unit) => { const position = mvpState.cities.find((item) => item.id === unit.cityId)!; return <text key={unit.id} x={position.x - 1} y={position.y - 4} className="army">⚑</text>; })}
            </svg>
            <p role="status" className="map-alert">{message}</p>
          </section>

          {/* Right: click-driven province + outliner panel */}
          <aside className="info-card" aria-label="信息面板">
            <h2>{selectedCity.name}</h2>
            <p className="muted">{selectedCity.state === 'Jingzhou' ? '荆州' : '扬州'} · 所属：{selectedCityOwnerName}</p>
            <dl className="province-stats">
              <div><dt>治理度</dt><dd>{selectedCity.governance}</dd></div>
              <div><dt>防御</dt><dd>{selectedCity.fort}</dd></div>
              <div><dt>补给</dt><dd>{selectedCity.supply}</dd></div>
              <div><dt>人口</dt><dd>{selectedCity.population}</dd></div>
            </dl>
            <h3>驻军</h3>
            {selectedCityArmies.length > 0
              ? <ul className="army-list">{selectedCityArmies.map((unit) => <li key={unit.id}><span>{unit.strength} 战力</span><span className="muted">{unit.food} 粮食</span></li>)}</ul>
              : <p className="muted">暂无驻军</p>}
          </aside>
        </div>

        {/* EU4-style bottom bar: war-log ticker */}
        <footer className="controlbar">
          <details className="log-drop"><summary>事件记录</summary><ul>{mvpState.log.slice(-8).map((entry, index) => <li key={`${entry}-${index}`}>{displayLog(entry)}</li>)}</ul></details>
          <p className="log-ticker" aria-hidden="true">{latestLog}</p>
        </footer>
      </div>
    </main>
  );
}

