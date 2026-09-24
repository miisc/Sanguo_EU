import { useEffect, useRef, useState } from 'react';
import { FixedStepController, type SimulationSpeed } from './simulation/timeController';
import { applyMvpCommand, createMvpState, serializeMvpState, deserializeMvpState, getLegalMoves, getRecruitmentCapacity, type MvpCommand, type MvpState } from './simulation/mvp';

const stepMs = 250;
const frameMs = 16;
const seed = 196;

const commandNames: Record<MvpCommand['type'], string> = {
  'advance-month': '推进月份', 'move-army': '移动军队', 'move-officer': '调动武将', recruit: '招募士兵', govern: '治理城市',
  develop: '开发商业', cultivate: '开垦农业', 'build-fort': '筑城', levy: '征税', train: '训练', resupply: '补给',
  diplomacy: '外交谈判', aid: '援助', marriage: '联姻', 'declare-war': '宣战', battle: '决战', siege: '攻城', peace: '议和', 'external-diplomacy': '对外外交'
};

const unitTypeNames: Record<'infantry' | 'cavalry' | 'archer' | 'navy', string> = { infantry: '步兵', cavalry: '骑兵', archer: '弓兵', navy: '水军' };

const roleNames: Record<string, string> = { ruler: '君主', advisor: '军师', general: '武将' };

const stanceNames: Record<'neutral' | 'hostile' | 'truce', string> = { neutral: '中立', hostile: '敌对', truce: '休战' };

const cityNames: Record<string, string> = {
  xiangyang: '襄阳', jiangling: '江陵', jiangxia: '江夏', wuling: '武陵', changsha: '长沙',
  shouchun: '寿春', hefei: '合肥', lujiang: '庐江', jianye: '建业', wujun: '吴郡', kuaiji: '会稽', xinye: '新野'
};

type DialogCommand = MvpCommand['type'] | 'truce' | 'alliance' | 'tribute' | 'external-truce';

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

function translateError(message: string) {
  const text = message.replace(/MVP command failed: /, '').replace(/Invalid MVP save: /, '');
  const translations: Array<[RegExp, string]> = [
    [/^no war to end$/, '当前双方没有战争。'],
    [/^faction "([^"]+)" does not exist$/, '势力“$1”不存在。'],
    [/^city "([^"]+)" does not exist$/, '城市“$1”不存在。'],
    [/^army "([^"]+)" does not exist$/, '军队“$1”不存在。'],
    [/^officer "([^"]+)" does not exist$/, '武将“$1”不存在。'],
    [/^officer does not belong to faction$/, '该武将不属于当前势力。'],
    [/^city is not owned by faction$/, '该城市不属于当前势力。'],
    [/^army is not owned by faction$/, '该军队不属于当前势力。'],
    [/^move is not connected, not owned, or illegal for this army type\/current war state$/, '该路线不连通、目标不属于己方，或当前军队无法通行。'],
    [/^army lacks food for movement$/, '军队粮食不足，无法移动。'],
    [/^recruitment amount must be a positive integer$/, '招募数量必须是正整数。'],
    [/^governance amount must be a positive integer$/, '治理数量必须是正整数。'],
    [/^develop amount must be a positive integer$/, '商业开发数量必须是正整数。'],
    [/^cultivate amount must be a positive integer$/, '农业开垦数量必须是正整数。'],
    [/^train amount must be a positive integer$/, '训练数量必须是正整数。'],
    [/^resupply amount must be a positive integer$/, '补给数量必须是正整数。'],
    [/^aid amount must be a positive integer$/, '援助数量必须是正整数。'],
    [/^governance cannot exceed 100$/, '治理度不能超过 100。'],
    [/^commerce cannot exceed 100$/, '商业不能超过 100。'],
    [/^agriculture cannot exceed 100$/, '农业不能超过 100。'],
    [/^training cannot exceed 100$/, '训练度不能超过 100。'],
    [/^city has no population to levy$/, '该城市没有可征收的人口。'],
    [/^insufficient manpower or gold$/, '兵员或黄金不足。'],
    [/^insufficient gold: governance costs (\d+)$/, '黄金不足：治理需要 $1 黄金。'],
    [/^insufficient gold: develop costs (\d+)$/, '黄金不足：开发需要 $1 黄金。'],
    [/^insufficient gold: cultivate costs (\d+)$/, '黄金不足：开垦需要 $1 黄金。'],
    [/^insufficient gold: fort costs (\d+)$/, '黄金不足：筑城需要 $1 黄金。'],
    [/^insufficient gold or food to train$/, '黄金或粮食不足，无法训练。'],
    [/^insufficient food to resupply$/, '粮食不足，无法补给。'],
    [/^resupply requires the army to be in a friendly city$/, '军队必须位于己方城市才能补给。'],
    [/^cannot negotiate with self$/, '不能与自身势力外交。'],
    [/^insufficient legitimacy for alliance$/, '名望不足，无法缔结同盟。'],
    [/^insufficient relations for alliance$/, '关系值不足，无法缔结同盟。'],
    [/^factions are already at war$/, '双方已经处于战争状态。'],
    [/^factions are not at war$/, '双方并未处于战争状态。'],
    [/^cannot aid self$/, '不能援助自身势力。'],
    [/^cannot aid an external power$/, '不能援助外部势力。'],
    [/^cannot marry self$/, '不能与自身势力联姻。'],
    [/^cannot arrange marriage with an external power$/, '不能与外部势力联姻。'],
    [/^cannot arrange marriage while at war$/, '战争期间不能联姻。'],
    [/^a marriage alliance already exists between these factions$/, '双方已经存在联姻关系。'],
    [/^external pressure is too high for a truce$/, '外部压力过高，无法议和。'],
    [/^insufficient legitimacy to negotiate with an external power$/, '名望不足，无法与外部势力议和。'],
    [/^siege requires an enemy city and army at its location$/, '围攻需要敌方城市，且军队必须位于该城市。'],
    [/^armies must belong to different factions$/, '交战双方必须属于不同势力。'],
    [/^armies are not in an adjacent battle location$/, '两支军队不在相邻的交战位置。'],
    [/^save is not valid JSON$/, '存档数据不是有效的 JSON 格式。'],
    [/^save version is unsupported$/, '存档版本不受支持。']
  ];
  const translated = translations.reduce((value, [pattern, replacement]) => value.replace(pattern, replacement), text);
  return /[A-Za-z]/.test(translated) ? '当前操作不满足条件。' : translated;
}

function displayError(error: unknown) {
  return error instanceof Error ? `操作失败：${translateError(error.message)}` : '操作失败，请检查当前条件。';
}

export default function App() {
  const [mvpState, setMvpState] = useState<MvpState>(() => createMvpState(seed));
  const [isRunning, setIsRunning] = useState(false);
  const [speed, setSpeed] = useState<SimulationSpeed>(1);
  const [message, setMessage] = useState('准备就绪，请选择一项行动。');
  const [saveText, setSaveText] = useState('');
  const [replay, setReplay] = useState<MvpCommand[]>([]);
  const [selectedCityId, setSelectedCityId] = useState('xiangyang');
  const [isProvinceModalOpen, setIsProvinceModalOpen] = useState(false);
  const [isDiplomacyModalOpen, setIsDiplomacyModalOpen] = useState(false);
  const [isArmyModalOpen, setIsArmyModalOpen] = useState(false);
  const [selectedArmyId, setSelectedArmyId] = useState('liu-biao-army');
  const [selectedTargetId, setSelectedTargetId] = useState('yuan-shu');
  const [activeCommand, setActiveCommand] = useState<DialogCommand | null>(null);
  const [dialogCityId, setDialogCityId] = useState('xiangyang');
  const [dialogArmyId, setDialogArmyId] = useState('liu-biao-army');
  const [dialogTargetId, setDialogTargetId] = useState('yuan-shu');
  const [dialogOfficerId, setDialogOfficerId] = useState('');
  const [dialogOfficerIds, setDialogOfficerIds] = useState<string[]>([]);
  const [dialogUnitType, setDialogUnitType] = useState<'infantry' | 'cavalry' | 'archer'>('infantry');
  const [dialogAmount, setDialogAmount] = useState(5);
  const [dialogAidResource, setDialogAidResource] = useState<'gold' | 'food'>('gold');
  const [dialogMessage, setDialogMessage] = useState('');
  const [mapZoom, setMapZoom] = useState(1);
  const controllerRef = useRef<FixedStepController | null>(null);

  const dispatchCommands = (commands: MvpCommand[], fromDialog = false): boolean => {
    try {
      const next = commands.reduce(applyMvpCommand, mvpState);
      setMvpState(next);
      setReplay((current) => [...current, ...commands]);
      setMessage(`已执行：${commandNames[commands[commands.length - 1].type]}（${commands.length} 项）`);
      if (fromDialog) setDialogMessage('');
      return true;
    } catch (error) {
      const errorMessage = displayError(error);
      if (fromDialog) setDialogMessage(errorMessage); else setMessage(errorMessage);
      return false;
    }
  };
  const dispatch = (command: MvpCommand, fromDialog = false) => dispatchCommands([command], fromDialog);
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
  const openCommand = (command: DialogCommand) => {
    setIsProvinceModalOpen(false);
    setIsDiplomacyModalOpen(false);
    setIsArmyModalOpen(false);
    setDialogCityId(selectedCityId);
    setDialogArmyId(selectedArmyId);
    const firstMove = command === 'move-army' ? getLegalMoves(mvpState, selectedArmyId)[0]?.to : undefined;
    const firstOfficerDestination = mvpState.cities.find((item) => item.ownerFactionId === mvpState.factions[0].id && item.id !== selectedCityId)?.id;
    const defaultOfficer = command === 'train'
      ? mvpState.persons.find((item) => item.factionId === mvpState.factions[0].id && item.cityId === (mvpState.armies.find((army) => army.id === selectedArmyId)?.cityId ?? selectedCityId))
      : mvpState.persons.find((item) => item.factionId === mvpState.factions[0].id && item.cityId === selectedCityId);
    setDialogTargetId(command === 'move-officer' ? firstOfficerDestination ?? selectedCityId : firstMove ?? selectedTargetId);
    setDialogOfficerId('');
    setDialogOfficerIds(defaultOfficer ? [defaultOfficer.id] : []);
    setDialogAmount(command === 'train' || command === 'resupply' ? 10 : command === 'aid' ? 20 : 5);
    setDialogMessage('');
    setActiveCommand(command);
  };
  const closeCommand = () => {
    setDialogMessage('');
    setActiveCommand(null);
  };
  const openProvinceDetails = (cityId: string) => {
    setSelectedCityId(cityId);
    setIsProvinceModalOpen(true);
  };
  const closeProvinceDetails = () => setIsProvinceModalOpen(false);
  const openDiplomacyDetails = (factionId: string) => {
    setSelectedTargetId(factionId);
    setIsDiplomacyModalOpen(true);
  };
  const closeDiplomacyDetails = () => setIsDiplomacyModalOpen(false);
  const openArmyDetails = (armyId: string) => {
    const army = playerArmies.find((unit) => unit.id === armyId);
    if (!army) return;
    setSelectedArmyId(army.id);
    setSelectedCityId(army.cityId);
    setIsArmyModalOpen(true);
  };
  const closeArmyDetails = () => setIsArmyModalOpen(false);
  const toggleDialogOfficer = (officerId: string) => {
    setDialogOfficerIds((current) => current.includes(officerId) ? current.filter((id) => id !== officerId) : [...current, officerId]);
  };
  const changeMapZoom = (delta: number) => setMapZoom((current) => Math.min(2.5, Math.max(1, Number((current + delta).toFixed(1)))));
  const mapViewBox = `${50 - 50 / mapZoom} ${45 - 45 / mapZoom} ${100 / mapZoom} ${90 / mapZoom}`;

  if (controllerRef.current === null) {
    controllerRef.current = new FixedStepController({
      stepMs, speed,
      onStep: () => {
        setMvpState((current) => applyMvpCommand(current, { type: 'advance-month' }));
        setReplay((current) => [...current, { type: 'advance-month' }]);
      }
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
  const playerOwnsSelectedCity = selectedCity.ownerFactionId === player.id;
  const playerArmies = mvpState.armies.filter((unit) => unit.factionId === player.id);
  const selectedArmy = playerArmies.find((unit) => unit.id === selectedArmyId) ?? playerArmies[0];
  const isAtWarWith = (factionId: string) => mvpState.wars.some((war) => (war.a === player.id && war.b === factionId) || (war.b === player.id && war.a === factionId));
  const battleTargets = selectedArmy
    ? mvpState.armies.filter((enemy) => enemy.factionId !== player.id && isAtWarWith(enemy.factionId) && mvpState.map.roads.some((road) => (road.from === selectedArmy.cityId && road.to === enemy.cityId) || (road.to === selectedArmy.cityId && road.from === enemy.cityId)))
    : [];
  const siegeCity = selectedArmy ? mvpState.cities.find((item) => item.id === selectedArmy.cityId && item.ownerFactionId !== player.id) : undefined;
  const diplomacyTargets = mvpState.factions.filter((item) => item.id !== player.id);
  const selectedTarget = diplomacyTargets.find((item) => item.id === selectedTargetId) ?? diplomacyTargets[0];
  const relationWith = (targetId: string) => {
    const found = mvpState.relations.find((item) => (item.a === player.id && item.b === targetId) || (item.a === targetId && item.b === player.id));
    return found ? found.value : 50;
  };
  const cityOfficersInPanel = mvpState.persons.filter((item) => item.cityId === selectedCity.id);
  const caoCao = mvpState.externalPowers.find((item) => item.id === 'cao-cao');
  const dialogCity = mvpState.cities.find((item) => item.id === dialogCityId) ?? selectedCity;
  const dialogArmy = playerArmies.find((item) => item.id === dialogArmyId) ?? selectedArmy;
  const dialogTarget = diplomacyTargets.find((item) => item.id === dialogTargetId) ?? selectedTarget;
  const dialogCityOfficers = mvpState.persons.filter((item) => item.factionId === player.id && item.cityId === dialogCity.id);
  const dialogOfficer = dialogCityOfficers.find((item) => item.id === dialogOfficerId) ?? dialogCityOfficers[0];
  const dialogMilitaryOfficers = dialogArmy ? mvpState.persons.filter((item) => item.factionId === player.id && item.cityId === dialogArmy.cityId) : [];
  const availableDialogOfficers = activeCommand === 'train' ? dialogMilitaryOfficers : dialogCityOfficers;
  const selectedCommandOfficers = availableDialogOfficers.filter((item) => dialogOfficerIds.includes(item.id));
  const dialogLegalMoves = dialogArmy ? getLegalMoves(mvpState, dialogArmy.id) : [];
  const dialogBattleTargets = dialogArmy
    ? mvpState.armies.filter((enemy) => enemy.factionId !== player.id && isAtWarWith(enemy.factionId) && mvpState.map.roads.some((road) => (road.from === dialogArmy.cityId && road.to === enemy.cityId) || (road.to === dialogArmy.cityId && road.from === enemy.cityId)))
    : [];
  const dialogSiegeCity = dialogArmy ? mvpState.cities.find((item) => item.id === dialogArmy.cityId && item.ownerFactionId !== player.id) : undefined;
  const dialogTitle: Record<DialogCommand, string> = {
    recruit: '招募士兵', govern: '治理城市', develop: '开发商业', cultivate: '开垦农业', 'build-fort': '筑城', levy: '征税',
    'move-army': '移动军队', 'move-officer': '调动武将', train: '训练军队', resupply: '补给粮草', battle: '决战', siege: '围攻城池',
    truce: '请求停战', alliance: '缔结同盟', aid: '援助势力', marriage: '联姻', 'declare-war': '宣战', peace: '缔结和平',
    tribute: '向曹操进贡', 'external-truce': '与曹操议和', 'advance-month': '推进月份', diplomacy: '外交谈判', 'external-diplomacy': '对外外交'
  };
  const confirmCommand = () => {
    if (!activeCommand) return;
    const amount = Math.floor(dialogAmount);
    const officerIds = selectedCommandOfficers.length > 0 ? selectedCommandOfficers.map((item) => item.id) : dialogOfficer?.id ? [dialogOfficer.id] : [];
    let commands: MvpCommand[] = [];
    if (['recruit', 'govern', 'develop', 'cultivate', 'levy'].includes(activeCommand)) commands = officerIds.map((officerId) => ({ type: activeCommand, factionId: player.id, cityId: dialogCity.id, officerId, ...(activeCommand === 'recruit' ? { unitType: dialogUnitType } : {}), ...(activeCommand !== 'levy' ? { amount } : {}) } as MvpCommand));
    if (activeCommand === 'build-fort') commands = [{ type: 'build-fort', factionId: player.id, cityId: dialogCity.id }];
    if (activeCommand === 'move-army') commands = [{ type: 'move-army', armyId: dialogArmy.id, toCityId: dialogTargetId }];
    if (activeCommand === 'move-officer') commands = officerIds.map((officerId) => ({ type: 'move-officer', factionId: player.id, officerId, toCityId: dialogTargetId }));
    if (activeCommand === 'train') commands = officerIds.map((officerId) => ({ type: 'train', factionId: player.id, armyId: dialogArmy.id, officerId, amount }));
    if (activeCommand === 'resupply') commands = [{ type: 'resupply', factionId: player.id, armyId: dialogArmy.id, amount }];
    if (activeCommand === 'battle') commands = [{ type: 'battle', attackerArmyId: dialogArmy.id, defenderArmyId: dialogTargetId }];
    if (activeCommand === 'siege' && dialogSiegeCity) commands = [{ type: 'siege', armyId: dialogArmy.id, cityId: dialogSiegeCity.id }];
    if (activeCommand === 'truce' || activeCommand === 'alliance') commands = [{ type: 'diplomacy', factionId: player.id, targetFactionId: dialogTarget.id, action: activeCommand }];
    if (activeCommand === 'aid') commands = [{ type: 'aid', factionId: player.id, targetFactionId: dialogTarget.id, resource: dialogAidResource, amount }];
    if (activeCommand === 'marriage') commands = [{ type: 'marriage', factionId: player.id, targetFactionId: dialogTarget.id }];
    if (activeCommand === 'declare-war') commands = [{ type: 'declare-war', factionId: player.id, targetFactionId: dialogTarget.id }];
    if (activeCommand === 'peace') commands = [{ type: 'peace', factionId: player.id, targetFactionId: dialogTarget.id }];
    if (activeCommand === 'tribute') commands = [{ type: 'external-diplomacy', factionId: player.id, externalId: 'cao-cao', action: 'tribute' }];
    if (activeCommand === 'external-truce') commands = [{ type: 'external-diplomacy', factionId: player.id, externalId: 'cao-cao', action: 'truce' }];
    if (activeCommand === 'advance-month') commands = [{ type: 'advance-month' }];
    if (commands.length > 0 && dispatchCommands(commands, true)) closeCommand();
  };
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
            <div title="当前势力"><dt><span className="resource-icon" aria-hidden="true">旗</span><span className="resource-label">势力</span></dt><dd>{player.name}</dd></div>
            <div title="黄金"><dt><span className="resource-icon" aria-hidden="true">金</span><span className="resource-label">黄金</span></dt><dd>{player.resources.gold}</dd></div>
            <div title="粮食"><dt><span className="resource-icon" aria-hidden="true">粮</span><span className="resource-label">粮食</span></dt><dd>{player.resources.food}</dd></div>
            <div title="兵员"><dt><span className="resource-icon" aria-hidden="true">兵</span><span className="resource-label">兵员</span></dt><dd>{player.resources.manpower}</dd></div>
            <div title="名望"><dt><span className="resource-icon" aria-hidden="true">名</span><span className="resource-label">名望</span></dt><dd>{player.legitimacy}</dd></div>
          </dl>
          {caoCao && <div className="external-power" data-testid="external-power" title="外部邻居">外部邻居 {caoCao.name} · 压力 {caoCao.pressure} · {stanceNames[caoCao.stance]}</div>}
          <div className="topbar-tools">
            <div className="time-controls">
              <span className="game-date">{mvpState.date.year}年{mvpState.date.month}月</span>
              <span className={`run-state ${isRunning ? 'is-running' : ''}`}>{isRunning ? '运行中' : '已暂停'}</span>
              <button type="button" className="play-toggle" onClick={() => setIsRunning((value) => !value)}>{isRunning ? '暂停' : '继续'}</button>
              <div className="speed-picker" role="group" aria-label="游戏速度">
                {[1, 2, 3].map((value) => <button key={value} type="button" aria-label={`${value}倍`} aria-pressed={speed === value} onClick={() => setSpeed(value as SimulationSpeed)}><span aria-hidden="true">{value === 1 ? '▶' : '▶'.repeat(value)}</span></button>)}
              </div>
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

        <div className="hud-body">
          {/* Center: map takes the visual focus */}
          <section className="map-stage" aria-label="战略地图" onWheel={(event) => { event.preventDefault(); changeMapZoom(event.deltaY < 0 ? 0.1 : -0.1); }}>
            <div className="map-zoom-controls" role="group" aria-label="地图缩放">
              <button type="button" aria-label="放大地图" onClick={() => changeMapZoom(0.2)}>+</button>
              <span>{Math.round(mapZoom * 100)}%</span>
              <button type="button" aria-label="缩小地图" onClick={() => changeMapZoom(-0.2)}>−</button>
              <button type="button" aria-label="重置地图缩放" onClick={() => setMapZoom(1)}>重置</button>
            </div>
            <svg viewBox={mapViewBox} role="img" aria-label="荆州与扬州地图" preserveAspectRatio="xMidYMid meet">
              {mvpState.map.roads.map((road) => { const from = mvpState.cities.find((item) => item.id === road.from)!; const to = mvpState.cities.find((item) => item.id === road.to)!; return <line key={road.id} x1={from.x} y1={from.y} x2={to.x} y2={to.y} className={road.terrain === 'water' ? 'water-road' : 'land-road'} />; })}
              {mvpState.cities.map((item) => <g
                key={item.id}
                className="city-node"
                role="button"
                tabIndex={0}
                aria-label={`查看${item.name}信息`}
                onClick={() => openProvinceDetails(item.id)}
                onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openProvinceDetails(item.id); } }}
              ><circle cx={item.x} cy={item.y} r="1.8" className={`city city-${item.ownerFactionId}${item.id === selectedCityId ? ' city-selected' : ''}`} /><text x={item.x + 2.2} y={item.y + .7}>{item.name}</text></g>)}
              {mvpState.armies.map((unit) => { const position = mvpState.cities.find((item) => item.id === unit.cityId)!; return <text key={unit.id} x={position.x - .7} y={position.y - 2.8} className="army">⚑</text>; })}
            </svg>
            <p role="status" className="map-alert">{message}</p>
          </section>

          {/* Right: EU4-style outliner for attention items and navigation */}
          <aside className="outliner-panel" aria-label="大纲">
            <h2>大纲</h2>
            <details className="outliner-group" open>
              <summary>待处理事项</summary>
              <ul className="outliner-list">
                {caoCao && <li><button type="button" onClick={() => openCommand('tribute')}>曹操压力 {caoCao.pressure} <span>{stanceNames[caoCao.stance]}</span></button></li>}
              </ul>
            </details>
            <details className="outliner-group" open>
              <summary>军队（{playerArmies.length}）</summary>
              <ul className="outliner-list">
                {playerArmies.map((unit) => <li key={unit.id}><button type="button" aria-pressed={selectedArmy?.id === unit.id} onClick={() => openArmyDetails(unit.id)}><span>{cityNames[unit.cityId] ?? unit.cityId} · {unitTypeNames[unit.unitType]}</span><span>{unit.strength}</span></button></li>)}
              </ul>
            </details>
            <details className="outliner-group" open>
              <summary>城市（{mvpState.cities.filter((city) => city.ownerFactionId === player.id).length}）</summary>
              <ul className="outliner-list">
                {mvpState.cities.filter((city) => city.ownerFactionId === player.id).map((city) => <li key={city.id}><button type="button" onClick={() => openProvinceDetails(city.id)}><span>{city.name}</span><span className={city.governance < 40 ? 'outliner-warning' : ''}>治{city.governance}</span></button></li>)}
              </ul>
            </details>
            <details className="outliner-group">
              <summary>武将（{mvpState.persons.filter((person) => person.factionId === player.id).length}）</summary>
              <ul className="outliner-list">
                {mvpState.persons.filter((person) => person.factionId === player.id).map((person) => <li key={person.id}><button type="button" onClick={() => person.cityId && openProvinceDetails(person.cityId)} disabled={!person.cityId}><span>{person.name}</span><span>{roleNames[person.role] ?? person.role}</span></button></li>)}
              </ul>
            </details>
            <details className="outliner-group">
              <summary>外交关系（{diplomacyTargets.length}）</summary>
              <ul className="outliner-list">
                {diplomacyTargets.map((faction) => <li key={faction.id}><button type="button" aria-pressed={selectedTarget?.id === faction.id} onClick={() => openDiplomacyDetails(faction.id)}><span>{faction.name}</span><span>{relationWith(faction.id)}</span></button></li>)}
              </ul>
            </details>
          </aside>
        </div>

        {isDiplomacyModalOpen && selectedTarget && <div className="diplomacy-modal-backdrop" role="presentation" onMouseDown={closeDiplomacyDetails}>
          <section className="diplomacy-modal" role="dialog" aria-modal="true" aria-labelledby="diplomacy-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
            <header className="province-modal-header">
              <div><h2 id="diplomacy-dialog-title">外交关系：{selectedTarget.name}</h2><p className="muted">当前关系：{relationWith(selectedTarget.id)}</p></div>
              <button type="button" className="modal-close" aria-label="关闭外交详情" onClick={closeDiplomacyDetails}>×</button>
            </header>
            <div className="diplomacy-modal-body">
              <p className="muted">选择一项外交行动，确认参数后执行。</p>
              <div className="diplomacy-actions">
                <button type="button" onClick={() => openCommand('truce')}>请求停战</button>
                <button type="button" onClick={() => openCommand('alliance')}>缔结同盟</button>
                <button type="button" onClick={() => openCommand('marriage')}>联姻</button>
                <button type="button" onClick={() => openCommand('aid')}>援助</button>
                <button type="button" onClick={() => openCommand('declare-war')}>宣战</button>
                <button type="button" onClick={() => openCommand('peace')}>缔结和平</button>
              </div>
            </div>
          </section>
        </div>}

        {isArmyModalOpen && selectedArmy && <div className="army-modal-backdrop" role="presentation" onMouseDown={closeArmyDetails}>
          <section className="army-modal" role="dialog" aria-modal="true" aria-labelledby="army-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
            <header className="province-modal-header">
              <div><h2 id="army-dialog-title">{unitTypeNames[selectedArmy.unitType]} · {cityNames[selectedArmy.cityId] ?? selectedArmy.cityId}</h2><p className="muted">军队详情 · {selectedArmy.strength} 战力</p></div>
              <button type="button" className="modal-close" aria-label="关闭军队详情" onClick={closeArmyDetails}>×</button>
            </header>
            <div className="army-modal-body">
              <dl className="army-stats">
                <div><dt>战力</dt><dd>{selectedArmy.strength}</dd></div>
                <div><dt>士气</dt><dd>{selectedArmy.morale}</dd></div>
                <div><dt>训练</dt><dd>{selectedArmy.training}</dd></div>
                <div><dt>补给</dt><dd>{selectedArmy.supply}</dd></div>
                <div><dt>粮食</dt><dd>{selectedArmy.food}</dd></div>
              </dl>
              <p className="army-location">当前位置：{cityNames[selectedArmy.cityId] ?? selectedArmy.cityId}</p>
              <div className="army-modal-actions">
                <button type="button" onClick={() => openCommand('move-army')}>移动军队</button>
                <button type="button" onClick={() => openCommand('train')}>训练军队</button>
                <button type="button" onClick={() => openCommand('resupply')}>补给粮草</button>
                <button type="button" onClick={() => openCommand('battle')} disabled={battleTargets.length === 0}>决战</button>
                <button type="button" onClick={() => openCommand('siege')} disabled={!siegeCity}>围攻城池</button>
              </div>
            </div>
          </section>
        </div>}

        {isProvinceModalOpen && <div className="province-modal-backdrop" role="presentation" onMouseDown={closeProvinceDetails}>
          <section className="province-modal" role="dialog" aria-modal="true" aria-labelledby="province-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
            <header className="province-modal-header">
              <div><h2 id="province-dialog-title">{selectedCity.name}</h2><p className="muted">{selectedCity.state === 'Jingzhou' ? '荆州' : '扬州'} · 所属：{selectedCityOwnerName}</p></div>
              <button type="button" className="modal-close" aria-label="关闭省份详情" onClick={closeProvinceDetails}>×</button>
            </header>
            <div className="province-modal-body">
              <dl className="province-stats">
                <div><dt>治理度</dt><dd>{selectedCity.governance}</dd></div>
                <div><dt>商业</dt><dd>{selectedCity.commerce}</dd></div>
                <div><dt>农业</dt><dd>{selectedCity.agriculture}</dd></div>
                <div><dt>防御</dt><dd>{selectedCity.fort}</dd></div>
                <div><dt>补给</dt><dd>{selectedCity.supply}</dd></div>
                <div><dt>人口</dt><dd>{selectedCity.population}</dd></div>
              </dl>
              <div className="province-modal-actions">
                {playerOwnsSelectedCity && <><button type="button" onClick={() => openCommand('govern')}>治理城市</button><button type="button" onClick={() => openCommand('develop')}>开发商业</button><button type="button" onClick={() => openCommand('cultivate')}>开垦农业</button><button type="button" onClick={() => openCommand('build-fort')}>筑城</button><button type="button" onClick={() => openCommand('levy')}>征税</button><button type="button" onClick={() => openCommand('recruit')}>招募士兵</button><button type="button" onClick={() => openCommand('move-officer')}>调动武将</button></>}
              </div>
              <h3>驻军</h3>
              {selectedCityArmies.length > 0 ? <ul className="army-list">{selectedCityArmies.map((unit) => <li key={unit.id}><span>{unitTypeNames[unit.unitType]} · {unit.strength} 战力</span><span className="muted">训练 {unit.training} · {unit.food} 粮食</span></li>)}</ul> : <p className="muted">暂无驻军</p>}
              <h3>在城武将</h3>
              {cityOfficersInPanel.length > 0 ? <ul className="officer-list">{cityOfficersInPanel.map((person) => <li key={person.id} className="officer-row"><div className="officer-head"><span className="officer-name">{person.name}</span><span className="muted">{roleNames[person.role] ?? person.role}</span></div><div className="officer-values" aria-label={`${person.name}能力`}><span>政 {person.politics}</span><span>统 {person.leadership}</span><span>智 {person.intellect}</span><span>武 {person.might}</span></div></li>)}</ul> : <p className="muted">暂无在城武将</p>}
            </div>
          </section>
        </div>}

        {/* EU4-style bottom bar: war-log ticker */}
        <footer className="controlbar">
          <details className="log-drop"><summary>事件记录</summary><ul>{mvpState.log.slice(-8).map((entry, index) => <li key={`${entry}-${index}`}>{displayLog(entry)}</li>)}</ul></details>
          <p className="log-ticker" aria-hidden="true">{latestLog}</p>
        </footer>
      </div>
      {activeCommand && <div className="command-modal-backdrop" role="presentation" onMouseDown={closeCommand}>
        <section className="command-modal" role="dialog" aria-modal="true" aria-labelledby="command-dialog-title" onMouseDown={(event) => event.stopPropagation()}>
          <header className="command-modal-header">
            <h2 id="command-dialog-title">{dialogTitle[activeCommand]}</h2>
            <button type="button" className="modal-close" aria-label="关闭命令窗口" onClick={closeCommand}>×</button>
          </header>
          <div className="command-modal-body">
            {['recruit', 'govern', 'develop', 'cultivate', 'build-fort', 'levy'].includes(activeCommand) && <label className="command-field">所在城市
              <select aria-label="所在城市" value={dialogCity.id} onChange={(event) => { setDialogCityId(event.target.value); setDialogOfficerId(''); }}>
                {mvpState.cities.filter((item) => item.ownerFactionId === player.id).map((item) => <option key={item.id} value={item.id}>{item.name} · 治理{item.governance}</option>)}
              </select>
            </label>}
            {activeCommand === 'move-officer' && <label className="command-field">当前城市
              <select aria-label="当前城市" value={dialogCity.id} onChange={(event) => { setDialogCityId(event.target.value); setDialogOfficerId(''); }}>
                {mvpState.cities.filter((item) => item.ownerFactionId === player.id && mvpState.persons.some((person) => person.factionId === player.id && person.cityId === item.id)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>}
            {activeCommand === 'move-officer' && <fieldset className="command-field command-officer-picker"><legend>调动武将（可多选）</legend>
              {dialogCityOfficers.length > 0 ? <div className="officer-checkbox-list">{dialogCityOfficers.map((item) => <label key={item.id}><input type="checkbox" checked={dialogOfficerIds.includes(item.id)} onChange={() => toggleDialogOfficer(item.id)} /><span>{item.name}</span><small>{roleNames[item.role] ?? item.role}</small></label>)}</div> : <p className="muted">该城无可调动武将</p>}
            </fieldset>}
            {activeCommand === 'move-officer' && <label className="command-field">目标城市
              <select aria-label="目标城市" value={dialogTargetId} onChange={(event) => setDialogTargetId(event.target.value)} disabled={mvpState.cities.filter((item) => item.ownerFactionId === player.id && item.id !== dialogCity.id).length === 0}>
                {mvpState.cities.filter((item) => item.ownerFactionId === player.id && item.id !== dialogCity.id).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>}
            {['recruit', 'govern', 'develop', 'cultivate', 'levy'].includes(activeCommand) && <fieldset className="command-field command-officer-picker"><legend>执行武将（可多选）</legend>
              {dialogCityOfficers.length > 0 ? <div className="officer-checkbox-list">{dialogCityOfficers.map((item) => <label key={item.id}><input type="checkbox" checked={dialogOfficerIds.includes(item.id)} onChange={() => toggleDialogOfficer(item.id)} /><span>{item.name}</span><small>政治 {item.politics}</small></label>)}</div> : <p className="muted">该城无可用武将</p>}
            </fieldset>}
            {activeCommand === 'recruit' && <label className="command-field">兵种
              <select aria-label="招募兵种" value={dialogUnitType} onChange={(event) => setDialogUnitType(event.target.value as 'infantry' | 'cavalry' | 'archer')}>
                <option value="infantry">步兵</option><option value="cavalry">骑兵</option><option value="archer">弓兵</option>
              </select>
            </label>}
            {['recruit', 'govern', 'develop', 'cultivate'].includes(activeCommand) && <label className="command-field">数量
              <input aria-label="数量" type="number" min="1" max={activeCommand === 'recruit' ? getRecruitmentCapacity(mvpState, dialogCity.id) : 100} value={dialogAmount} onChange={(event) => setDialogAmount(Number(event.target.value))} />
            </label>}
            {['move-army', 'train', 'resupply', 'battle', 'siege'].includes(activeCommand) && <label className="command-field">执行军队
              <select aria-label="执行军队" value={dialogArmy?.id ?? ''} onChange={(event) => { setDialogArmyId(event.target.value); setDialogOfficerId(''); }}>
                {playerArmies.map((unit) => <option key={unit.id} value={unit.id}>{cityNames[unit.cityId] ?? unit.cityId} · {unitTypeNames[unit.unitType]} · {unit.strength}战力</option>)}
              </select>
            </label>}
            {activeCommand === 'move-army' && <label className="command-field">目的地
              <select aria-label="目的地" value={dialogTargetId} onChange={(event) => setDialogTargetId(event.target.value)} disabled={dialogLegalMoves.length === 0}>
                {dialogLegalMoves.length > 0 ? dialogLegalMoves.map((move) => <option key={move.to} value={move.to}>{cityNames[move.to] ?? move.to} · 距离{move.distance}</option>) : <option>无合法路线</option>}
              </select>
            </label>}
            {activeCommand === 'train' && <>
              <fieldset className="command-field command-officer-picker"><legend>统兵武将（可多选）</legend>
                {dialogMilitaryOfficers.length > 0 ? <div className="officer-checkbox-list">{dialogMilitaryOfficers.map((item) => <label key={item.id}><input type="checkbox" checked={dialogOfficerIds.includes(item.id)} onChange={() => toggleDialogOfficer(item.id)} /><span>{item.name}</span><small>统率 {item.leadership}</small></label>)}</div> : <p className="muted">该地无可用武将</p>}
              </fieldset>
              <label className="command-field">训练量<input aria-label="训练量" type="number" min="1" max="100" value={dialogAmount} onChange={(event) => setDialogAmount(Number(event.target.value))} /></label>
            </>}
            {activeCommand === 'resupply' && <label className="command-field">补给量<input aria-label="补给量" type="number" min="1" value={dialogAmount} onChange={(event) => setDialogAmount(Number(event.target.value))} /></label>}
            {activeCommand === 'battle' && <label className="command-field">敌军
              <select aria-label="敌军" value={dialogTargetId} onChange={(event) => setDialogTargetId(event.target.value)} disabled={dialogBattleTargets.length === 0}>
                {dialogBattleTargets.length > 0 ? dialogBattleTargets.map((unit) => <option key={unit.id} value={unit.id}>{cityNames[unit.cityId] ?? unit.cityId} · {unit.strength}战力</option>) : <option>无相邻交战敌军</option>}
              </select>
            </label>}
            {activeCommand === 'siege' && <p className="command-summary">目标城池：{dialogSiegeCity?.name ?? '当前军队不在敌方城池'}</p>}
            {['truce', 'alliance', 'aid', 'marriage', 'declare-war', 'peace'].includes(activeCommand) && <>
              <label className="command-field">目标势力
                <select aria-label="目标势力" value={dialogTarget.id} onChange={(event) => setDialogTargetId(event.target.value)}>
                  {diplomacyTargets.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </label>
              <p className="command-summary">当前关系：{relationWith(dialogTarget.id)}</p>
            </>}
            {activeCommand === 'aid' && <>
              <label className="command-field">援助资源
                <select aria-label="援助资源" value={dialogAidResource} onChange={(event) => setDialogAidResource(event.target.value as 'gold' | 'food')}><option value="gold">黄金</option><option value="food">粮草</option></select>
              </label>
              <label className="command-field">援助数量<input aria-label="援助数量" type="number" min="1" value={dialogAmount} onChange={(event) => setDialogAmount(Number(event.target.value))} /></label>
            </>}
            {activeCommand === 'build-fort' && <p className="command-summary">{dialogCity.name} 城防 {dialogCity.fort} / 5，筑城费用 {(dialogCity.fort + 1) * 40} 黄金。</p>}
            {activeCommand === 'levy' && <p className="command-summary">征税会消耗 {dialogCity.name} 的人口与 1 点名望。</p>}
            {activeCommand === 'advance-month' && <p className="command-summary">确认推进一个月并结算所有势力收入、补给与历史事件。</p>}
            {activeCommand === 'tribute' && <p className="command-summary">向曹操进贡 30 黄金，降低北方压力 20。</p>}
            {activeCommand === 'external-truce' && <p className="command-summary">以当前名望和北方压力尝试与曹操议和。</p>}
          </div>
          <p className={`command-modal-status${dialogMessage ? ' has-error' : ''}`} role="status">{dialogMessage || '请核对命令参数后确认执行。'}</p>
          <footer className="command-modal-footer">
            <button type="button" onClick={closeCommand}>取消</button>
            <button type="button" className="command-confirm" disabled={(activeCommand === 'move-army' && dialogLegalMoves.length === 0) || (activeCommand === 'battle' && dialogBattleTargets.length === 0) || (activeCommand === 'siege' && !dialogSiegeCity)} onClick={confirmCommand}>确认执行</button>
          </footer>
        </section>
      </div>}
    </main>
  );
}

