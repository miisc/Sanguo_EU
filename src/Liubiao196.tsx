import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { worldNoticeDurationMs } from './simulation/generated/worldNoticeDuration';
import {
  applyLiubiao196Command,
  createLiubiao196State,
  deserializeLiubiao196State,
  getLiubiao196CampaignFoodRequirement,
  getLiubiao196CampaignDiplomacyBlockReason,
  getLiubiao196BattlePreview,
  getLiubiao196CityActionPersons,
  getLiubiao196CampaignDepartureMorale,
  getLiubiao196CampaignTravelDays,
  getLiubiao196AdviserRecommendations,
  getLiubiao196IntelligenceForObserver,
  getLiubiao196ScoutPreview,
  getLiubiao196ProposalPreview,
  getLiubiao196InstantDiplomacyPreview,
  getLiubiao196DiplomacyCooldownRemaining,
  liubiao196DiplomacyActions,
  liubiao196DiplomacyActionLabel,
  getLiubiao196ScoutedRoadsForObserver,
  getLiubiao196FriendlyRoute,
  getLiubiao196RoadDays,
  getLiubiao196CityDefenseEfficiency,
  getLiubiao196CityGarrisonShortage,
  getLiubiao196CityYields,
  getLiubiao196NextMonthCityProjection,
  getLiubiao196CityMonthlyPopulationGrowthRate,
  getLiubiao196CityPublicOrder,
  getLiubiao196EffectiveAttribute,
  getLiubiao196PersonAge,
  getLiubiao196TransferFoodRequirement,
  getLiubiaoPersonRelation,
  isLiubiao196BlockingNotification,
  liubiao196Roads,
  liubiao196MaxMobilizedPopulationPercent,
  liubiao196TroopsTotal,
  liubiao196TrainingParams,
  liubiao196AttackPower,
  liubiao196CityDefense,
  getLiubiao196TrainTroopsOfficers,
  getLiubiao196TrainingCooldownRemaining,
  getLiubiao196DevelopmentOfficers,
  getLiubiao196IncumbentGovernor,
  getLiubiao196DevelopmentCooldownRemaining,
  getLiubiao196FortifyCooldownRemaining,
  getLiubiao196PacifyCooldownRemaining,
  getLiubiao196LevyCooldownRemaining,
  getLiubiao196CivicActionOfficers,
  getLiubiao196CivicActionPreview,
  getLiubiao196FactionMeasure,
  getLiubiao196ResearchPreview,
  getLiubiao196FacilityBuildPreviews,
  liubiao196CivicParams,
  getLiubiao196RansomPreview,
  getLiubiao196DraftPreview,
  getLiubiao196ExecutePreview,
  isLiubiao196WorldNotification,
  planLiubiao196Recruitment,
  serializeLiubiao196State,
  type Liubiao196Command,
  type Liubiao196Troops,
  type Liubiao196Office,
  type Liubiao196PersonMemory,
  type Liubiao196Region,
  type Liubiao196State,
  type Liubiao196DiplomacyAction
} from './simulation/liubiao196';
import { liubiao196WorldCityIds } from './simulation/worldCatalog';
import {
  liubiao196FacilityCatalog, liubiao196FacilitySlots, liubiao196GrowthParams, liubiao196ResearchCatalog,
  type Liubiao196FacilityKind
} from './simulation/growthCatalog';
import { domesticDevelopmentParams } from './simulation/generated/domesticDevelopmentParams';

const seed = 196;
const mvpPersonIds = new Set(['liu-biao', 'cai-mao', 'kuai-yue', 'huang-zu', 'wen-pin', 'zhang-xiu', 'jia-xu', 'hu-che-er', 'jingnan-commander', 'jingnan-officer',
  'liu-bei', 'cao-cao', 'yuan-shao', 'sun-quan', 'yuan-shu', 'kong-rong', 'lu-bu', 'liu-yao', 'ma-teng', 'han-sui', 'liu-yan', 'zhang-lu', 'qingzhou-commander']);
const courtOffices: readonly Readonly<{ id: Exclude<Liubiao196Office, 'none' | 'administrator'>; label: string }>[] = [
  { id: 'strategist', label: '军师' }, { id: 'chief-of-staff', label: '长史' }, { id: 'principal-clerk', label: '主簿' },
  { id: 'regional-inspector', label: '别驾从事' }, { id: 'regional-clerk', label: '治中从事' },
  { id: 'staff-officer', label: '参军' }, { id: 'general', label: '将军' }
];
const officeLabels: Record<Liubiao196Office, string> = {
  none: '无官职', administrator: '太守', strategist: '军师', 'chief-of-staff': '长史',
  'principal-clerk': '主簿', 'regional-inspector': '别驾从事', 'regional-clerk': '治中从事',
  'staff-officer': '参军', general: '将军'
};
const educationFocuses: readonly Readonly<{ id: NonNullable<Liubiao196State['persons'][number]['educationFocus']>; label: string }>[] = [
  { id: 'civil', label: '文治' }, { id: 'martial', label: '武略' }, { id: 'strategy', label: '谋略' },
  { id: 'administration', label: '政务' }, { id: 'diplomacy', label: '外交' }
];
const memoryEventLabels: Record<Liubiao196PersonMemory['eventType'], string> = {
  appointment: '任命', visit: '拜访', gift: '赠礼', recruitment: '登用', aid: '援助', proposal: '外交提议',
  treaty: '条约生效', 'break-treaty': '断交', attack: '遭到攻击', occupation: '城市易主', capture: '被俘',
  release: '获释', execution: '处斩', succession: '君主继承', marriage: '家庭关系', adoption: '收养',
  birth: '出生', education: '教育', death: '人物死亡'
};
const factionColor: Record<string, string> = {
  'liu-biao': '#ad3d32', 'zhang-xiu': '#a66d2f', 'huang-zu': '#54788a', 'cao-cao': '#3e6f94', 'yuan-shao': '#76528c', 'sun-quan': '#836743',
  'jingnan-gentry': '#376f6c', 'he-yi': '#627b3d', 'huang-shao': '#9b8425', 'liu-pi': '#47715a', 'he-man': '#996341',
  'local-xuchang': '#687168', 'local-ruyang': '#536d70', 'local-chen': '#82745d',
  'liu-bei': '#9d4b3b', 'yuan-shu': '#9a7c3d', 'kong-rong': '#517b68', 'qingzhou-turbans': '#797339',
  'lu-bu': '#9b3b37', 'liu-yao': '#5e777d', 'ma-teng': '#8a6842', 'han-sui': '#685b45',
  'liu-yan': '#547253', 'zhang-lu': '#726b4b'
};

function storageKey(slot: number) { return `sanguo-eu-liubiao196-slot-${slot}`; }
function getRouteMarkerPosition(
  route: readonly { id: string; x: number; y: number }[], remainingDays: number, mode: 'army' | 'person' = 'army'
) {
  const routeDays = (sourceId: string, targetId: string) => getLiubiao196RoadDays(sourceId, targetId, mode)!;
  const totalDays = route.slice(1).reduce((total, target, index) => {
    const source = route[index]!;
    return total + routeDays(source.id, target.id);
  }, 0);
  let daysTravelled = totalDays - remainingDays;
  for (let index = 1; index < route.length; index += 1) {
    const source = route[index - 1]!;
    const target = route[index]!;
    const roadDays = routeDays(source.id, target.id);
    if (daysTravelled <= roadDays) {
      const progress = daysTravelled / roadDays;
      return { x: source.x + (target.x - source.x) * progress, y: source.y + (target.y - source.y) * progress };
    }
    daysTravelled -= roadDays;
  }
  return { x: route.at(-1)!.x, y: route.at(-1)!.y };
}
const minMapZoom = 0.75;
const maxMapZoom = 2.5;
const mapZoomStep = 0.25;
const provinceNames: Record<Liubiao196Region, string> = {
  Jizhou: '冀州', Qingzhou: '青州', Yanzhou: '兖州', Yuzhou: '豫州', Xuzhou: '徐州',
  Yangzhou: '扬州', Jingzhou: '荆州', Yizhou: '益州', Liangzhou: '凉州',
  Sili: '司隶', Bingzhou: '并州', Youzhou: '幽州', Jiaozhou: '交州'
};
const warReasonLabels: Record<'take-city' | 'retaliation' | 'ally-defense' | 'independence', string> = {
  'take-city': '攻取城池', retaliation: '报复反击', 'ally-defense': '援盟', independence: '独立战争'
};

function describePeaceTerm(state: Liubiao196State, term: Liubiao196State['peaceProposals'][number]['term']) {
  if (term.kind === 'cede-city') return `割让${state.cities.find((city) => city.id === term.cityId)?.name ?? term.cityId}`;
  if (term.kind === 'resources') return `支付黄金 ${term.gold}、粮草 ${term.food}`;
  return '战败方臣服';
}

function getMusterResourceCapacity(budget: number, cavalrySharePercent: number) {
  let minimum = 0;
  let maximum = Math.max(0, Math.floor(budget));
  while (minimum < maximum) {
    const recruits = Math.ceil((minimum + maximum) / 2);
    const cost = recruits + 2 * Math.floor(recruits * cavalrySharePercent / 100);
    if (cost <= budget) minimum = recruits;
    else maximum = recruits - 1;
  }
  return minimum;
}

// Shared by action quantities only; selection, speed and other non-quantity
// controls retain their existing interactions.
function QuantityRange({ id, label, name, value, min = 0, max, unit = '人', step = 1, disabled = false, onChange }: {
  id: string; label: string; name?: string; value: number; min?: number; max: number;
  unit?: string; step?: number; disabled?: boolean; onChange: (value: number) => void;
}) {
  return <div className="recruitment-slider">
    <label htmlFor={id}>{label} <output htmlFor={id}>{value.toLocaleString()} {unit}</output></label>
    <input id={id} aria-label={label} name={name} type="range" min={min} max={max} step={step}
      value={value} disabled={disabled || min === max}
      onChange={(event) => onChange(Math.min(max, Math.max(min, Math.floor(Number(event.target.value) || 0))))} />
    <div className="muster-slider-bounds"><span>{min.toLocaleString()} {unit}</span><span>{max.toLocaleString()} {unit}</span></div>
  </div>;
}

function formatGrowthDate(date: { year: number; month: number; day: number }) {
  return `${date.year}-${String(date.month).padStart(2, '0')}-${String(date.day).padStart(2, '0')}`;
}

function liubiao196FacilityCatalogName(kind: Liubiao196FacilityKind) {
  return liubiao196FacilityCatalog.find((definition) => definition.kind === kind)?.name ?? kind;
}

function liubiao196FacilityCatalogEffect(kind: Liubiao196FacilityKind) {
  return liubiao196FacilityCatalog.find((definition) => definition.kind === kind)?.effect ?? '';
}

function ActionDialog({ title, onClose, children, docked = false }: { title: string; onClose: () => void; children: ReactNode; docked?: boolean }) {
  const dialogRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const previousFocus = document.activeElement;
    return () => { if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus(); };
  }, []);
  useEffect(() => {
    const root = dialogRef.current;
    // 停靠操作区不抢输入焦点，保证地图点选与快捷键连续可用
    const input = docked ? null : root?.querySelector<HTMLElement>('input:not(:disabled), select:not(:disabled)');
    (input
      ?? root?.querySelector<HTMLElement>('.command-modal-body button:not(:disabled)')
      ?? root?.querySelector<HTMLElement>('button'))?.focus();
  }, [title, docked]);
  if (docked) return <section ref={dialogRef} className="command-workspace command-modal" role="dialog" aria-label={title}>
    <header className="command-modal-header"><h2>{title}</h2><button className="modal-close" type="button" aria-label={`关闭${title}`} onClick={onClose}>×</button></header>
    <div className="command-modal-body">{children}</div>
  </section>;
  return createPortal(<div className="command-modal-backdrop" onMouseDown={(event) => { event.preventDefault(); onClose(); }}>
    <section ref={dialogRef} className="command-modal action-dialog" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()} onKeyDown={(event) => {
      if (event.key === 'Escape') { event.preventDefault(); onClose(); }
      if (event.key !== 'Tab') return;
      const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]'));
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }}>
      <header className="command-modal-header"><h2>{title}</h2><button className="modal-close" type="button" aria-label={`关闭${title}`} onClick={onClose}>×</button></header>
      <div className="command-modal-body">{children}</div>
    </section>
  </div>, document.body);
}

// Notification sessions follow ActionDialog's entry/restore pattern, but cannot
// be dismissed with Escape. Keep the session mounted across report/load changes
// so restoration never captures one of the notification's own controls.
function NotificationDialog({ children, battle, restoreFallback }: {
  children: ReactNode; battle: boolean; restoreFallback: () => HTMLElement | null;
}) {
  const dialogRef = useRef<HTMLElement>(null);
  const fallbackRef = useRef(restoreFallback);
  fallbackRef.current = restoreFallback;
  const controls = (root: HTMLElement) => Array.from(root.querySelectorAll<HTMLElement>(
    'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex="0"]'
  )).filter((control) => {
    if (control.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
    for (let parent = control.parentElement; parent && parent !== root; parent = parent.parentElement) {
      if (parent.tagName === 'DETAILS' && !parent.hasAttribute('open')) {
        const summary = parent.querySelector(':scope > summary');
        if (!summary?.contains(control)) return false;
      }
    }
    return true;
  });
  useLayoutEffect(() => {
    const root = dialogRef.current!;
    const previousFocus = document.activeElement;
    const containFocus = (event: FocusEvent) => {
      if (event.target instanceof Node && !root.contains(event.target)) (controls(root)[0] ?? root).focus();
    };
    document.addEventListener('focusin', containFocus);
    return () => {
      document.removeEventListener('focusin', containFocus);
      const target = previousFocus instanceof HTMLElement && previousFocus.isConnected
        && previousFocus !== document.body ? previousFocus : fallbackRef.current();
      target?.focus();
    };
  }, []);
  useLayoutEffect(() => {
    const root = dialogRef.current!;
    if (!root.contains(document.activeElement)) (controls(root)[0] ?? root).focus();
  });
  return <div className="command-modal-backdrop"><section ref={dialogRef}
    className={`command-modal${battle ? ' battle-result-modal' : ''}`}
    role="dialog" aria-modal="true" aria-label="事件通知" tabIndex={-1}
    onKeyDown={(event) => {
      if (event.key !== 'Tab') return;
      event.preventDefault();
      const available = controls(event.currentTarget);
      const index = available.indexOf(document.activeElement as HTMLElement);
      const next = index < 0 ? 0 : (index + (event.shiftKey ? -1 : 1) + available.length) % available.length;
      (available[next] ?? event.currentTarget).focus();
    }}>
    <div className="command-modal-body">{children}</div>
  </section></div>;
}

export default function Liubiao196() {
  const [state, setState] = useState<Liubiao196State>(() => createLiubiao196State(seed));
  const [selectedCityId, setSelectedCityId] = useState('xiangyang');
  const [selectedFactionId, setSelectedFactionId] = useState('liu-biao');
  const [panelMode, setPanelMode] = useState<'city' | 'faction' | null>(null);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState<1 | 3>(1);
  const [mapZoom, setMapZoom] = useState(1);
  const [mapPan, setMapPan] = useState({ x: 0, y: 0 });
  const [message, setMessage] = useState('请选择城市，开始经营荆州。');
  const [campaignDraft, setCampaignDraft] = useState<{ fromCityId: string; commanderId: string; deputyId: string; infantry: number; cavalry: number; navy: number; food: number } | null>(null);
  const [transferDraft, setTransferDraft] = useState<{ fromCityId: string; officerId: string; infantry: number; cavalry: number; navy: number } | null>(null);
  const [recruitment, setRecruitment] = useState({ cityId: 'xiangyang', infantry: 600, cavalry: 0 });
  const [campaignQuantities, setCampaignQuantities] = useState<(Liubiao196Troops & { cityId: string; food: number | null }) | null>(null);
  const [transferQuantities, setTransferQuantities] = useState<(Liubiao196Troops & { cityId: string }) | null>(null);
  const [isMusterModalOpen, setIsMusterModalOpen] = useState(false);
  const [actionModal, setActionModal] = useState<'internal' | 'military' | 'diplomacy' | null>(null);
  const [commandMode, setCommandMode] = useState<'internal' | 'military' | 'diplomacy' | null>(null);
  const [internalAction, setInternalAction] = useState<'appoint' | 'move-person' | 'develop-commerce' | 'develop-agriculture' | 'fortify-city' | 'pacify-city' | 'levy-tax'>('appoint');
  const [militaryAction, setMilitaryAction] = useState<'recruit' | 'campaign' | 'transfer' | 'train-troops'>('campaign');
  const [pendingTargetId, setPendingTargetId] = useState<string | null>(null);
  const [cityMenu, setCityMenu] = useState<{ cityId: string; x: number; y: number; category: 'internal' | 'military' | 'diplomacy' | null } | null>(null);
  const [diplomacyAction, setDiplomacyAction] = useState<Liubiao196DiplomacyAction | null>(null);
  const cityMenuRef = useRef<HTMLDivElement>(null);
  const cityMenuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [musterCavalrySharePercent, setMusterCavalrySharePercent] = useState(0);
  const [musterCityAmounts, setMusterCityAmounts] = useState<Record<string, number>>({});
  const [excludedMusterCityIds, setExcludedMusterCityIds] = useState<string[]>([]);
  const [hoveredCityId, setHoveredCityId] = useState<string | null>(null);
  const [floaters, setFloaters] = useState<{ id: number; cityId: string; text: string }[]>([]);
  const [campaignPreset, setCampaignPreset] = useState<{ commanderId: string; deputyId: string; infantry: number; cavalry: number; navy: number } | null>(null);
  const [campaignCommanderId, setCampaignCommanderId] = useState<string | null>(null);
  const pauseButtonRef = useRef<HTMLButtonElement>(null);
  const [resourceDeltas, setResourceDeltas] = useState<{ gold: { value: number; key: number } | null; food: { value: number; key: number } | null }>({ gold: null, food: null });
  const mapStageRef = useRef<HTMLElement>(null);
  const mapWorldRef = useRef<HTMLDivElement>(null);
  const mapViewRef = useRef({ zoom: 1, pan: { x: 0, y: 0 } });
  const dragRef = useRef<{ pointerId: number; x: number; y: number; panX: number; panY: number; active: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const floaterIdRef = useRef(0);
  const previousResourcesRef = useRef<{ gold: number; food: number } | null>(null);
  const worldNotificationTimersRef = useRef(new Map<string, number>());
  mapViewRef.current = { zoom: mapZoom, pan: mapPan };
  const pushFloater = (cityId: string, text: string) => {
    floaterIdRef.current += 1;
    const id = floaterIdRef.current;
    setFloaters((current) => [...current, { id, cityId, text }]);
    window.setTimeout(() => setFloaters((current) => current.filter((floater) => floater.id !== id)), 1600);
  };

  const dispatch = (command: Liubiao196Command, feedback?: { text: string; cityId?: string; floater?: string }) => {
    try {
      setState(applyLiubiao196Command(state, command));
      setMessage(feedback?.text ?? '命令已执行。');
      if (feedback?.cityId) pushFloater(feedback.cityId, feedback.floater ?? feedback.text);
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message.replace('Liubiao 196 command failed: ', '操作失败：') : '操作失败。');
      return false;
    }
  };

  // 天下动态收录全部非阻断世界记录；阻断规则仍只对玩家势力相关通知生效。
  const visibleNotification = state.notifications.find((notification) => isLiubiao196BlockingNotification(state, notification));
  const worldNotifications = state.notifications.filter((notification) => isLiubiao196WorldNotification(state, notification));
  const hasBlockingNotification = visibleNotification !== undefined;
  const isRunning = running && state.gameOutcome === null && !hasBlockingNotification && actionModal === null && commandMode === null && !isMusterModalOpen;
  useEffect(() => {
    const timers = worldNotificationTimersRef.current;
    const worldIds = new Set(state.notifications
      .filter((notification) => isLiubiao196WorldNotification(state, notification))
      .map((notification) => notification.id));
    for (const [id, timer] of timers) {
      if (!worldIds.has(id)) { window.clearTimeout(timer); timers.delete(id); }
    }
    for (const id of worldIds) {
      if (timers.has(id)) continue;
      timers.set(id, window.setTimeout(() => {
        timers.delete(id);
        setState((current) => ({ ...current, notifications: current.notifications.filter((notification) => notification.id !== id || isLiubiao196BlockingNotification(current, notification)) }));
      }, worldNoticeDurationMs));
    }
  }, [state]);
  useEffect(() => () => {
    for (const timer of worldNotificationTimersRef.current.values()) window.clearTimeout(timer);
    worldNotificationTimersRef.current.clear();
  }, []);
  const closeCommands = () => {
    setCityMenu(null);
    setDiplomacyAction(null);
    setActionModal(null);
    setCommandMode(null);
    setCampaignDraft(null);
    setTransferDraft(null);
    setPendingTargetId(null);
    setCampaignQuantities(null);
    setTransferQuantities(null);
  };
  const stepBack = () => {
    if (cityMenu) {
      if (cityMenu.category) setCityMenu({ ...cityMenu, category: null });
      else { setCityMenu(null); cityMenuTriggerRef.current?.focus(); }
      return;
    }
    if (pendingTargetId) { setPendingTargetId(null); setMessage('已取消目标选择，可重新点选目标。'); return; }
    if (campaignDraft || transferDraft) {
      setCampaignDraft(null);
      setTransferDraft(null);
      setActionModal('military');
      setMessage('已返回编组。');
      return;
    }
    closeCommands();
  };
  const stepBackRef = useRef(stepBack);
  stepBackRef.current = stepBack;
  useEffect(() => {
    if (!commandMode && !cityMenu) return;
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); stepBackRef.current(); } };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [commandMode, cityMenu]);
  useEffect(() => {
    if (!cityMenu) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !cityMenuRef.current?.contains(event.target)) setCityMenu(null);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [cityMenu !== null]);
  useEffect(() => {
    if (hasBlockingNotification) setCityMenu(null);
  }, [hasBlockingNotification]);
  useEffect(() => {
    if (cityMenu) cityMenuRef.current?.querySelector<HTMLButtonElement>('[data-category]')?.focus();
  }, [cityMenu?.cityId]);
  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = window.setInterval(() => setState((current) => current.gameOutcome || current.notifications.some((notification) => isLiubiao196BlockingNotification(current, notification))
      ? current
      : applyLiubiao196Command(current, { type: 'advance-day' })), 700 / speed);
    return () => window.clearInterval(timer);
  }, [isRunning, speed]);

  const player = state.factions.find((faction) => faction.id === state.playerFactionId)!;
  const playerCharacter = player.rulerPersonId === null
    ? null
    : state.persons.find((person) => person.id === player.rulerPersonId) ?? null;
  const intelligenceObserverFactionId = state.playerFactionId;
  const canIssueCommands = state.gameOutcome === null;
  const playerMeasure = getLiubiao196FactionMeasure(state, player.id);
  const researchPreviews = liubiao196ResearchCatalog.map((definition) => getLiubiao196ResearchPreview(state, player.id, definition.line));
  const lowLoyaltyPersons = state.persons
    .filter((person) => person.factionId === player.id && person.status === 'alive'
      && person.loyalty < liubiao196GrowthParams.loyaltyWarning)
    .sort((first, second) => first.loyalty - second.loyalty || first.id.localeCompare(second.id));
  const cityIntelligence = intelligenceObserverFactionId
    ? getLiubiao196IntelligenceForObserver(state, intelligenceObserverFactionId, null)
    : [];
  const cityIntelligenceById = new Map(cityIntelligence.map((entry) => [entry.cityId, entry]));
  const mapCityViews = state.cities.map((city) => {
    const intelligence = cityIntelligenceById.get(city.id)
      ?? { cityId: city.id, status: 'unknown' as const, report: null, everObserved: false };
    const report = intelligence?.report;
    const ownerFactionId = intelligence?.status === 'current' ? city.ownerFactionId
      : report ? state.factions.find((faction) => faction.name === report.ownerFactionName)?.id ?? 'unknown'
        : 'unknown';
    return {
      ...city,
      agriculture: ownerFactionId === player.id ? city.agriculture : undefined,
      ownerFactionId,
      population: intelligence?.status === 'current' ? city.population : report?.population ?? 0,
      land: intelligence?.status === 'current' ? city.land : report?.land ?? 0,
      fort: intelligence?.status === 'current' ? city.fort : report?.fort ?? 0,
      fixedGarrison: intelligence?.status === 'current' ? city.fixedGarrison : report?.fixedGarrison ?? 0,
      movableGarrison: intelligence?.status === 'current' ? liubiao196TroopsTotal(city.movableGarrison) : report?.movableGarrison ?? 0,
      mobilizedPopulationPercent: intelligence?.status === 'current' ? city.mobilizedPopulationPercent : 0,
      welfare: ownerFactionId === player.id ? city.welfare : undefined,
      intelligence
    };
  });
  const knownCityViews = mapCityViews.filter((city) => city.intelligence?.everObserved);
  const selectedCityView = mapCityViews.find((city) => city.id === selectedCityId) ?? mapCityViews[0];
  const selectedCity = selectedCityView ?? {
    ...state.cities[0]!, ownerFactionId: 'unknown', population: 0, land: 0, fort: 0, fixedGarrison: 0,
    movableGarrison: 0, mobilizedPopulationPercent: 0, intelligence: null
  };
  const selectedCityCurrent = selectedCity.intelligence?.status === 'current';
  const selectedCityReport = selectedCity.intelligence?.report ?? null;
  const selectedCityCanonical = state.cities.find((city) => city.id === selectedCity.id) ?? null;
  const facilityPreviews = selectedCityCanonical && selectedCityCurrent && selectedCity.ownerFactionId === player.id
    ? getLiubiao196FacilityBuildPreviews(state, player.id, selectedCity.id) : [];
  const selectedGarrison: Liubiao196Troops = state.cities.find((city) => city.id === selectedCityId)?.movableGarrison ?? { infantry: 0, cavalry: 0, navy: 0 };
  const selectedGarrisonTotal = liubiao196TroopsTotal(selectedGarrison);
  const knownCityIds = new Set(knownCityViews.map((city) => city.id));
  // R-MAP-005 主动谍报：预览与已探听道路全部从模拟侧派生，UI 不复制公式或数值。
  const scoutPreviews = state.factions
    .filter((faction) => faction.id !== player.id)
    .map((faction) => getLiubiao196ScoutPreview(state, faction.id));
  const scoutedRoadViews = getLiubiao196ScoutedRoadsForObserver(state, player.id);
  const scoutedRoadKeys = new Set(scoutedRoadViews
    .filter((road) => road.days !== null)
    .map((road) => `${road.fromCityId}|${road.toCityId}`));
  const frontierTensionActive = state.historicalEvent.status === 'active';
  const selectedCityYields = getLiubiao196CityYields(selectedCity);
  const selectedOwner = selectedCityCurrent ? state.factions.find((faction) => faction.id === selectedCity.ownerFactionId) : undefined;
  const selectedCityOwnerName = selectedCityCurrent ? selectedOwner?.name ?? selectedCity.ownerFactionId
    : selectedCityReport?.ownerFactionName ?? '未知势力';
  const selectedCityHasIncumbentGovernor = selectedCityCurrent && selectedCity.ownerFactionId === player.id
    && getLiubiao196IncumbentGovernor(state, selectedCity.id) !== null;
  const selectedCityCanSetDevelopmentFocus = canIssueCommands && selectedCityCurrent && selectedCity.ownerFactionId === player.id;
  // 训练守军入口（UI-MIL-005）：军事菜单、城市点击军事菜单及城市详情军事快捷弹窗共用该表单。数值一律标「推断」。
  const trainingParams = liubiao196TrainingParams;
  const trainingCity = state.cities.find((city) => city.id === selectedCity.id);
  const trainingGarrison = trainingCity ? trainingCity.fixedGarrison + liubiao196TroopsTotal(trainingCity.movableGarrison) : 0;
  const trainingOfficers = selectedCityCurrent ? getLiubiao196TrainTroopsOfficers(state, player.id, selectedCity.id) : [];
  const trainingCooldown = trainingCity ? getLiubiao196TrainingCooldownRemaining(state, trainingCity) : 0;
  const trainingBlockReason = !trainingCity ? '无法训练：城市数据不可用。'
    : trainingCity.training >= trainingParams.max ? `训练度已达上限 ${trainingParams.max} [推断]，无法继续训练。`
      : trainingGarrison <= 0 ? '守军为空：固定守军与可调守军合计为 0，无法训练。'
        : trainingCooldown > 0 ? `训练冷却未满：还需 ${trainingCooldown} 日（同城 ${trainingParams.cooldownDays} 日冷却 [推断]）。`
          : player.resources.gold < trainingParams.costGold || player.resources.food < trainingParams.costFood
            ? `资源不足：需黄金 ${trainingParams.costGold} [推断]、粮草 ${trainingParams.costFood} [推断]，现有黄金 ${player.resources.gold}、粮草 ${player.resources.food}。`
            : trainingOfficers.length === 0 ? '无合格执行者：需要驻守本城的太守或本势力君主，且存活、未在途、非重病。'
              : null;
  const developmentKind = internalAction === 'develop-agriculture' ? 'agriculture' : 'commerce';
  const developmentParams = domesticDevelopmentParams[developmentKind];
  const developmentCity = selectedCityCurrent && selectedCity.ownerFactionId === player.id ? trainingCity : undefined;
  const developmentOfficers = developmentCity ? getLiubiao196DevelopmentOfficers(state, player.id, developmentCity.id) : [];
  const developmentLevel = developmentCity ? developmentKind === 'commerce' ? developmentCity.land : developmentCity.agriculture : 0;
  const developmentCost = developmentParams.baseCostGold + developmentParams.costPerLevelGold * developmentLevel;
  const developmentCooldown = developmentCity ? getLiubiao196DevelopmentCooldownRemaining(state, developmentCity, developmentKind) : 0;
  const developmentPlayerCanAct = developmentCity !== undefined && developmentOfficers.length > 0;
  const developmentTargetLevel = Math.min(developmentParams.maxLevel, developmentLevel + 1);
  const developmentCurrentYields = developmentCity
    ? getLiubiao196NextMonthCityProjection(developmentCity, frontierTensionActive).yields : null;
  const developmentBlockReason = !developmentCity ? '无可用己方城市数据。'
    : !developmentPlayerCanAct ? '无合格执行者：需要驻城的太守或本势力君主。'
      : developmentLevel >= developmentParams.maxLevel ? `等级已达上限 ${developmentParams.maxLevel}，无法继续发展。`
        : developmentCooldown > 0 ? `冷却未满：还需 ${developmentCooldown} 日（本项 ${developmentParams.cooldownDays} 日冷却）。`
          : player.resources.gold < developmentCost ? `金钱不足：需 ${developmentCost} 金，现有 ${player.resources.gold} 金。`
            : developmentOfficers.length === 0 ? '无合格执行者：需要驻城的太守或本势力君主，且存活、成年、健康、未被俘、未在途或执行任务。'
              : null;
  const developmentTargetYields = developmentCity && developmentBlockReason === null
    ? getLiubiao196NextMonthCityProjection({ ...developmentCity,
      land: developmentKind === 'commerce' ? developmentTargetLevel : developmentCity.land,
      agriculture: developmentKind === 'agriculture' ? developmentTargetLevel : developmentCity.agriculture }, frontierTensionActive).yields
    : null;
  // 修筑城防预览与模拟共用生成参数，不在 JSX 写死玩法数值。
  const fortifyParams = domesticDevelopmentParams.fortification;
  const fortifyCity = developmentCity;
  const fortifyOfficers = fortifyCity ? getLiubiao196DevelopmentOfficers(state, player.id, fortifyCity.id) : [];
  const fortifyCooldown = fortifyCity ? getLiubiao196FortifyCooldownRemaining(state, fortifyCity) : 0;
  const fortifyLevel = fortifyCity?.fort ?? 0;
  const fortifyTarget = Math.min(fortifyParams.maxFort, fortifyLevel + fortifyParams.increment);
  const fortifyPlayerCanAct = fortifyCity !== undefined && fortifyOfficers.length > 0;
  // 禁用原因优先级：无可用城市 → 玩家权限 → 城防已满 → 冷却未满 → 金粮不足 → 无合格执行者（U3 文案照抄排除项）。
  const fortifyBlockReason = !fortifyCity ? '无可用己方城市数据。'
    : !fortifyPlayerCanAct ? '无修筑权限：玩家须为君主或该城合格太守，且修筑由本城合格驻城执行者办理。'
      : fortifyLevel >= fortifyParams.maxFort ? `城防已达上限 ${fortifyParams.maxFort}，无法继续修筑。`
        : fortifyCooldown > 0 ? `修筑冷却未满：还需 ${fortifyCooldown} 日（本项 ${fortifyParams.cooldownDays} 日冷却）。`
          : player.resources.gold < fortifyParams.costGold || player.resources.food < fortifyParams.costFood
            ? `资源不足：需黄金 ${fortifyParams.costGold}、粮草 ${fortifyParams.costFood}，现有黄金 ${player.resources.gold}、粮草 ${player.resources.food}。`
            : fortifyOfficers.length === 0 ? '无合格执行者：需要驻城的太守或本势力君主，且存活、成年、健康、未被俘、未在途或执行任务。'
              : null;
  const civicAction = internalAction === 'pacify-city' || internalAction === 'levy-tax' ? internalAction : null;
  const civicCity = civicAction ? developmentCity : undefined;
  const civicOfficers = civicCity ? getLiubiao196CivicActionOfficers(state, player.id, civicCity.id) : [];
  const civicCooldown = !civicCity || !civicAction ? 0
    : civicAction === 'pacify-city' ? getLiubiao196PacifyCooldownRemaining(state, civicCity)
      : getLiubiao196LevyCooldownRemaining(state, civicCity);
  // 成本、增量与资源种类均取自模拟侧权威派生，UI 不复制公式或数值。
  const civicPreview = civicCity && civicAction
    ? getLiubiao196CivicActionPreview(civicCity, civicAction, frontierTensionActive) : null;
  const civicPlayerCanAct = civicCity !== undefined && civicOfficers.length > 0;
  const civicCapped = civicCity !== undefined && (civicAction === 'levy-tax'
    ? civicCity.welfare <= liubiao196CivicParams.minWelfare : civicCity.welfare >= liubiao196CivicParams.maxWelfare);
  const civicResourcesInsufficient = civicAction === 'pacify-city' && civicPreview !== null
    ? player.resources.gold < civicPreview.resourceAmount || player.resources.food < civicPreview.foodAmount : false;
  const civicBlockReason = !civicCity ? '无可用己方城市。'
    : !civicPlayerCanAct ? '无合格执行者：需要驻城的太守或本势力君主。'
      : civicCapped ? civicAction === 'levy-tax' ? '民生修正已达下限，无法临时征税。' : '民生修正已达上限，无法继续改善。'
        : civicCooldown > 0 ? `冷却未满：还需 ${civicCooldown} 日。`
          : civicResourcesInsufficient && civicPreview
            ? player.resources.gold < civicPreview.resourceAmount && player.resources.food < civicPreview.foodAmount
              ? `金钱与粮草不足：需 ${civicPreview.resourceAmount} 金、${civicPreview.foodAmount} 粮，现有 ${player.resources.gold} 金、${player.resources.food} 粮。`
              : player.resources.gold < civicPreview.resourceAmount
                ? `金钱不足：需 ${civicPreview.resourceAmount} 金，现有 ${player.resources.gold} 金。`
                : `粮草不足：需 ${civicPreview.foodAmount}，现有 ${player.resources.food}。`
            : civicOfficers.length === 0 ? '无合格执行者：需要本城太守或势力君主，且存活、年满 16 岁、驻守本城、未重病、未被俘、未在途调动或出征。'
              : null;
  useEffect(() => {
    const previous = previousResourcesRef.current;
    previousResourcesRef.current = { gold: player.resources.gold, food: player.resources.food };
    if (!previous) return;
    const gold = player.resources.gold - previous.gold;
    const food = player.resources.food - previous.food;
    if (!gold && !food) return;
    setResourceDeltas((current) => ({
      gold: gold ? { value: gold, key: (current.gold?.key ?? 0) + 1 } : current.gold,
      food: food ? { value: food, key: (current.food?.key ?? 0) + 1 } : current.food
    }));
  }, [player.resources.gold, player.resources.food]);
  const selectedFaction = state.factions.find((faction) => faction.id === selectedFactionId) ?? player;
  const playerCities = state.cities.filter((city) => city.ownerFactionId === player.id);
  const survivingOtherFactions = state.factions.filter((faction) => faction.id !== player.id
    && state.cities.some((city) => city.ownerFactionId === faction.id));
  const alliedOtherFactions = survivingOtherFactions.filter((faction) => state.treaties.some((treaty) => treaty.kind === 'alliance'
    && ((treaty.fromFactionId === player.id && treaty.toFactionId === faction.id)
      || (treaty.toFactionId === player.id && treaty.fromFactionId === faction.id))));
  const playerIsVassal = state.vassalRelations.some((relation) => relation.vassalFactionId === player.id);
  const playerWars = state.wars.filter((war) => war.status === 'active'
    && (war.attackerFactionId === player.id || war.defenderFactionId === player.id));
  const incomingDiplomacyProposal = visibleNotification?.proposalId
    ? state.proposals.find((proposal) => proposal.id === visibleNotification.proposalId) : undefined;
  const incomingPeaceProposal = visibleNotification?.proposalId
    ? state.peaceProposals.find((proposal) => proposal.id === visibleNotification.proposalId) : undefined;
  const playerFacingDiplomacyProposal = incomingDiplomacyProposal?.toFactionId === player.id ? incomingDiplomacyProposal : undefined;
  const playerFacingPeaceProposal = incomingPeaceProposal?.toFactionId === player.id ? incomingPeaceProposal : undefined;
  const incomingIndependenceRequest = visibleNotification?.requestId
    ? state.independenceRequests.find((request) => request.id === visibleNotification.requestId) : undefined;
  const musterOfficers = new Map(playerCities.map((city) => [city.id, getLiubiao196CityActionPersons(state, player.id, city.id)[0]]));
  const musterIncludedCityIds = playerCities.filter((city) => !excludedMusterCityIds.includes(city.id) && musterOfficers.get(city.id)).map((city) => city.id);
  const musterMaxRatio = liubiao196MaxMobilizedPopulationPercent;
  const musterDefaults = new Map(planLiubiao196Recruitment(state, player.id, 1, undefined, musterCavalrySharePercent)
    .map((allocation) => [allocation.cityId, allocation.infantry + allocation.cavalry]));
  let musterRemainingBudget = Math.min(player.resources.gold, player.resources.food);
  const musterAllocations = playerCities.flatMap((city) => {
    if (!musterIncludedCityIds.includes(city.id)) return [];
    const populationCapacity = Math.max(0, Math.floor(city.population * (musterMaxRatio - city.mobilizedPopulationPercent) / 100 + 1e-8));
    const capacity = Math.min(populationCapacity, getMusterResourceCapacity(musterRemainingBudget, musterCavalrySharePercent));
    const recruits = Math.min(capacity, musterCityAmounts[city.id] ?? musterDefaults.get(city.id) ?? 0);
    if (recruits <= 0) return [];
    const cavalry = Math.floor(recruits * musterCavalrySharePercent / 100);
    musterRemainingBudget -= recruits + cavalry * 2;
    return [{ cityId: city.id, infantry: recruits - cavalry, cavalry }];
  });
  const musterAllocationByCity = new Map(musterAllocations.map((allocation) => [allocation.cityId, allocation]));
  const musterCurrentAmounts = Object.fromEntries(playerCities.map((city) => {
    const allocation = musterAllocationByCity.get(city.id);
    return [city.id, excludedMusterCityIds.includes(city.id)
      ? musterCityAmounts[city.id] ?? musterDefaults.get(city.id) ?? 0
      : (allocation?.infantry ?? 0) + (allocation?.cavalry ?? 0)];
  }));
  const musterPlannedInfantry = musterAllocations.reduce((total, allocation) => total + allocation.infantry, 0);
  const musterPlannedCavalry = musterAllocations.reduce((total, allocation) => total + allocation.cavalry, 0);
  const musterCost = musterPlannedInfantry + musterPlannedCavalry * 3;
  const musterValid = musterPlannedInfantry + musterPlannedCavalry > 0 && musterCost <= player.resources.gold && musterCost <= player.resources.food;
  const travelingPersonIds = new Set([...state.personTransfers.map((transfer) => transfer.personId),
    ...state.campaigns.flatMap((campaign) => campaign.deputyId ? [campaign.commanderId, campaign.deputyId] : [campaign.commanderId])]);
  const marriageCandidates = playerCharacter ? state.persons.filter((person) => person.id !== playerCharacter.id && person.status === 'alive'
    && person.captive === null
    && getLiubiao196PersonAge(person, state.date) >= 18 && person.health !== 'severe' && person.sex !== playerCharacter.sex
    && person.spouseId === null && person.factionId === playerCharacter.factionId && person.cityId === selectedCity.id
    && selectedCity.id === playerCharacter.cityId && !travelingPersonIds.has(person.id)
    && getLiubiaoPersonRelation(state, person.id, playerCharacter.id).favor >= 60) : [];
  const concubineCandidates = playerCharacter ? state.persons.filter((person) => person.id !== playerCharacter.id && person.status === 'alive'
    && person.captive === null
    && getLiubiao196PersonAge(person, state.date) >= 18 && person.sex === 'female' && person.health !== 'severe'
    && person.spouseId === null && person.factionId === playerCharacter.factionId && person.cityId === selectedCity.id
    && selectedCity.id === playerCharacter.cityId && !travelingPersonIds.has(person.id)
    && !state.persons.some((owner) => owner.concubineIds.includes(person.id))
    && getLiubiaoPersonRelation(state, person.id, playerCharacter.id).favor >= 60) : [];
  const adoptableChildren = playerCharacter ? state.persons.filter((person) => person.factionId === playerCharacter.factionId && person.status === 'alive'
    && getLiubiao196PersonAge(person, state.date) >= 1 && getLiubiao196PersonAge(person, state.date) < 16
    && person.adoptiveParentId === null) : [];
  const familyChildren = playerCharacter ? state.persons.filter((person) => person.fatherId === playerCharacter.id || person.motherId === playerCharacter.id
    || person.adoptiveParentId === playerCharacter.id).sort((first, second) => first.id.localeCompare(second.id)) : [];
  const recentPlayerMemories = playerCharacter
    ? state.personMemories.filter((memory) => memory.observerPersonId === playerCharacter.id).slice(-5).reverse() : [];
  const actionPersons = selectedCityCurrent ? getLiubiao196CityActionPersons(state, player.id, selectedCity.id).filter((person) => mvpPersonIds.has(person.id)) : [];
  const factionCities = selectedFaction.id === player.id
    ? state.cities.filter((city) => city.ownerFactionId === selectedFaction.id)
    : knownCityViews.filter((city) => city.intelligence.report?.ownerFactionName === selectedFaction.name);
  const factionPersons = selectedFaction.id === player.id
    ? state.persons.filter((person) => person.factionId === selectedFaction.id && (mvpPersonIds.has(person.id) || person.id === selectedFaction.rulerPersonId))
    : [];
  const factionHeirCandidates = selectedFaction.id === player.id
    ? state.persons.filter((person) => person.factionId === selectedFaction.id && person.status === 'alive'
      && person.captive === null && getLiubiao196PersonAge(person, state.date) >= 16)
      .sort((first, second) => first.id.localeCompare(second.id))
    : [];
  const appointableFactionOfficers = factionPersons.filter((person) => person.status === 'alive' && person.id !== selectedFaction.rulerPersonId
    && getLiubiao196PersonAge(person, state.date) >= 16 && person.health !== 'severe' && person.office === 'none' && !travelingPersonIds.has(person.id));
  const adviserRecommendations = selectedFaction.id === player.id ? getLiubiao196AdviserRecommendations(state, selectedFaction.id) : [];
  const factionArmies = selectedFaction.id === player.id ? state.armies.filter((army) => army.factionId === selectedFaction.id) : [];
  const battleReport = visibleNotification?.battleReport;
  const battleAttackerLosses = battleReport?.casualties ? battleReport.casualties.attackerInfantry + battleReport.casualties.attackerCavalry + battleReport.casualties.attackerNavy : 0;
  const battleDefenderLosses = battleReport?.casualties ? battleReport.casualties.defenderFixedGarrison + battleReport.casualties.defenderMovableGarrison : 0;
  const respondVisibleNotice = (response: 'accept' | 'reject') => {
    if (playerFacingDiplomacyProposal && playerFacingDiplomacyProposal.status === 'pending') {
      dispatch({ type: 'respond-diplomacy', proposalId: playerFacingDiplomacyProposal.id, response });
      return;
    }
    if (playerFacingPeaceProposal && playerFacingPeaceProposal.status === 'pending') {
      dispatch({ type: 'respond-peace', proposalId: playerFacingPeaceProposal.id, response });
      return;
    }
    setMessage('该提议已失效，不能回应。');
  };
  const respondIndependence = (response: 'accept' | 'reject') => {
    if (!incomingIndependenceRequest || incomingIndependenceRequest.status !== 'pending'
      || incomingIndependenceRequest.suzerainFactionId !== player.id) {
      setMessage('该独立请求已失效，不能回应。');
      return;
    }
    dispatch({ type: 'respond-independence', requestId: incomingIndependenceRequest.id, response });
  };
  const clampZoom = (zoom: number) => Math.min(maxMapZoom, Math.max(minMapZoom, Math.round(zoom * 100) / 100));
  const changeMapZoom = (delta: number) => { mapWorldRef.current?.classList.remove('is-instant'); setMapZoom((zoom) => clampZoom(zoom + delta)); };
  useEffect(() => {
    const stage = mapStageRef.current;
    if (!stage) return undefined;
    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const { zoom, pan } = mapViewRef.current;
      // 鼠标滚轮按档缩放；触控板的细小增量连续缩放
      const stepped = event.deltaMode !== 0 || Math.abs(event.deltaY) >= 50;
      const nextZoom = clampZoom(stepped ? zoom + (event.deltaY < 0 ? mapZoomStep : -mapZoomStep) : zoom * Math.exp(-event.deltaY * 0.0025));
      if (nextZoom === zoom) return;
      const bounds = stage.getBoundingClientRect();
      const anchorX = event.clientX - bounds.left - bounds.width / 2;
      const anchorY = event.clientY - bounds.top - bounds.height / 2;
      const ratio = nextZoom / zoom;
      mapWorldRef.current?.classList.toggle('is-instant', !stepped);
      setMapZoom(nextZoom);
      setMapPan({ x: anchorX - (anchorX - pan.x) * ratio, y: anchorY - (anchorY - pan.y) * ratio });
    };
    stage.addEventListener('wheel', handleWheel, { passive: false });
    return () => stage.removeEventListener('wheel', handleWheel);
  }, []);
  const selectCity = (cityId: string) => {
    setSelectedCityId(cityId);
    setRecruitment({ cityId, infantry: 600, cavalry: 0 });
    setPanelMode('city');
  };
  const openFactionPanel = (factionId = player.id) => { closeCommands(); setSelectedFactionId(factionId); setPanelMode('faction'); };
  const selectedCityOfficers = selectedCityCurrent ? state.persons.filter((person) => person.status === 'alive' && person.cityId === selectedCity.id && mvpPersonIds.has(person.id) && !travelingPersonIds.has(person.id)) : [];
  const movableCityOfficers = actionPersons;
  const appointableCityOfficers = movableCityOfficers.filter((person) => person.office === 'none');
  const personMoveDestinations = selectedCity.ownerFactionId === player.id ? state.cities.flatMap((city) => {
    const route = getLiubiao196FriendlyRoute(state, player.id, selectedCity.id, city.id, 'person');
    return route ? [{ city, route: route.cityIds, days: route.days }] : [];
  }) : [];
  const recruitmentCapacity = Math.max(0, Math.floor(selectedCity.population * (liubiao196MaxMobilizedPopulationPercent - selectedCity.mobilizedPopulationPercent) / 100 + 1e-8));
  const recruitmentBudget = Math.floor(Math.min(player.resources.gold, player.resources.food));
  const recruitmentDraft = recruitment.cityId === selectedCity.id ? recruitment : { cityId: selectedCity.id, infantry: 600, cavalry: 0 };
  const recruitmentInfantry = Math.min(recruitmentDraft.infantry, recruitmentCapacity, recruitmentBudget);
  const recruitmentCavalry = Math.min(recruitmentDraft.cavalry, recruitmentCapacity - recruitmentInfantry, Math.floor((recruitmentBudget - recruitmentInfantry) / 3));
  const recruitmentForSelectedCity = { cityId: selectedCity.id, infantry: recruitmentInfantry, cavalry: recruitmentCavalry };
  const recruitmentInfantryMax = Math.min(recruitmentCapacity - recruitmentCavalry, recruitmentBudget - recruitmentCavalry * 3);
  const recruitmentCavalryMax = Math.min(recruitmentCapacity - recruitmentInfantry, Math.floor((recruitmentBudget - recruitmentInfantry) / 3));
  const recruitmentTotal = recruitmentForSelectedCity.infantry + recruitmentForSelectedCity.cavalry;
  const recruitmentCost = recruitmentForSelectedCity.infantry + recruitmentForSelectedCity.cavalry * 3;
  const projectedMobilizedPopulationPercent = selectedCity.population > 0
    ? selectedCity.mobilizedPopulationPercent + recruitmentTotal / selectedCity.population * 100
    : selectedCity.mobilizedPopulationPercent;
  const projectedCityState = { ...selectedCity, mobilizedPopulationPercent: projectedMobilizedPopulationPercent };
  const recruitmentValid = actionPersons.length > 0 && recruitmentTotal > 0 && recruitmentTotal <= recruitmentCapacity
    && player.resources.gold >= recruitmentCost && player.resources.food >= recruitmentCost;
  const territoryFactionIds = [...new Set(knownCityViews.flatMap((city) => city.ownerFactionId === 'unknown' ? [] : [city.ownerFactionId]))];
  const currentlyKnownFactionIds = new Set(knownCityViews
    .filter((city) => city.intelligence.status === 'current')
    .map((city) => city.ownerFactionId));
  const campaignMarkers = state.campaigns.filter((campaign) => campaign.factionId === player.id).map((campaign) => {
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
  // §6：召回入口的可见/可点条件与禁用原因（与模拟层 FR-1/FR-2/FR-7 同口径）。
  const recallAvailability = (campaign: Liubiao196State['campaigns'][number]) => {
    const origin = state.cities.find((city) => city.id === campaign.fromCityId);
    const owner = state.factions.find((faction) => faction.id === campaign.factionId);
    if (campaign.factionId !== player.id) return { enabled: false, reason: '非己方出征，无法召回' };
    if (campaign.remainingDays <= 0) return { enabled: false, reason: '已到达，按战斗结算' };
    if (!origin || origin.ownerFactionId !== campaign.factionId) return { enabled: false, reason: '出发城已不属本方' };
    if (!owner || owner.rulerPersonId !== state.playerPersonId) return { enabled: false, reason: '仅君主可召回' };
    return { enabled: true, reason: '' };
  };
  const transferMarkers = state.transfers.filter((transfer) => transfer.factionId === player.id).map((transfer) => {
    const route = transfer.route.map((cityId) => state.cities.find((city) => city.id === cityId)!);
    const routeDays = route.slice(1).reduce((total, target, index) => {
      const source = route[index]!;
      const road = liubiao196Roads.find(([from, to]) => from === source.id && to === target.id || from === target.id && to === source.id)!;
      return total + road[2];
    }, 0);
    let daysTravelled = routeDays - transfer.remainingDays;
    let x = route[0]!.x;
    let y = route[0]!.y;
    for (let index = 1; index < route.length; index += 1) {
      const target = route[index]!;
      const source = route[index - 1]!;
      const road = liubiao196Roads.find(([from, to]) => from === source.id && to === target.id || from === target.id && to === source.id)!;
      if (daysTravelled <= road[2]) {
        const progress = daysTravelled / road[2];
        x = source.x + (target.x - source.x) * progress;
        y = source.y + (target.y - source.y) * progress;
        break;
      }
      daysTravelled -= road[2];
      x = target.x;
      y = target.y;
    }
    return { ...transfer, route, x, y };
  });
  const personTransferMarkers = state.personTransfers.filter((transfer) => transfer.factionId === player.id).map((transfer) => {
    const route = transfer.route.map((cityId) => state.cities.find((city) => city.id === cityId)!);
    return { ...transfer, person: state.persons.find((person) => person.id === transfer.personId)!, route, ...getRouteMarkerPosition(route, transfer.remainingDays, 'person') };
  });
  const campaignNonFoodTargetReason = (sourceCityId: string, city: typeof mapCityViews[number]): string | null => {
    // Resolve knowledge first: never classify an unseen target using ground truth.
    if (city.intelligence.status !== 'current') return '情报不足，无法判定出征目标';
    if (city.ownerFactionId === player.id) return '己方城市不能作为出征目标';
    const road = liubiao196Roads.find(([from, to]) =>
      from === sourceCityId && to === city.id || to === sourceCityId && from === city.id);
    if (!road) return '与出发城市不相邻';
    return getLiubiao196CampaignDiplomacyBlockReason(state, player.id, city.ownerFactionId);
  };
  const campaignTargetUnavailableReason = (city: typeof mapCityViews[number]): string | null => {
    if (!campaignDraft) return null;
    const nonFoodReason = campaignNonFoodTargetReason(campaignDraft.fromCityId, city);
    if (nonFoodReason) return nonFoodReason;
    const troops = campaignDraft.infantry + campaignDraft.cavalry + campaignDraft.navy;
    const minimumFood = getLiubiao196CampaignFoodRequirement(state, campaignDraft.fromCityId, city.id, troops);
    const travelDays = getLiubiao196CampaignTravelDays(state, campaignDraft.fromCityId, city.id);
    return minimumFood > player.resources.food
      ? `行军预计${travelDays}日，需粮草${minimumFood}，缺少粮草${minimumFood - player.resources.food}` : null;
  };
  const campaignTargetPreviews = campaignDraft ? mapCityViews.flatMap((city) => {
    if (campaignTargetUnavailableReason(city)) return [];
    const target = state.cities.find((item) => item.id === city.id)!;
    const source = state.cities.find((city) => city.id === campaignDraft.fromCityId);
    const road = liubiao196Roads.find(([from, to]) => (from === campaignDraft.fromCityId && to === target.id) || (to === campaignDraft.fromCityId && from === target.id));
    if (!source || !road || target.ownerFactionId === player.id) return [];
    const troops = campaignDraft.infantry + campaignDraft.cavalry + campaignDraft.navy;
    const minimumFood = getLiubiao196CampaignFoodRequirement(state, source.id, target.id, troops);
    const days = getLiubiao196CampaignTravelDays(state, source.id, target.id);
    if (minimumFood > player.resources.food) return [];
    const commander = state.persons.find((person) => person.id === campaignDraft.commanderId);
    if (!commander) return [];
    const preview = getLiubiao196BattlePreview(state, source.id, target.id, commander.id,
      { infantry: campaignDraft.infantry, cavalry: campaignDraft.cavalry, navy: campaignDraft.navy });
    return [{ city: target, days, troops, minimumFood,
      attack: preview.attack, defense: preview.defense, factors: preview.factors,
      expectedWin: preview.expectedWin }];
  }) : [];
  const campaignTargetFoodShortages = campaignDraft ? mapCityViews.flatMap((city) => {
    const reason = campaignTargetUnavailableReason(city);
    return reason?.includes('缺少粮草') ? [{ city, reason }] : [];
  }) : [];
  const presetCommanderValid = campaignPreset && actionPersons.some((person) => person.id === campaignPreset.commanderId);
  const presetDeputyValid = campaignPreset && actionPersons.some((person) => person.id === campaignPreset.deputyId);
  const presetInfantry = campaignPreset ? Math.min(campaignPreset.infantry, selectedGarrison.infantry) : Math.min(600, selectedGarrison.infantry);
  const presetCavalry = campaignPreset ? Math.min(campaignPreset.cavalry, selectedGarrison.cavalry) : 0;
  const campaignDefaults = {
    commanderId: presetCommanderValid ? campaignPreset.commanderId : actionPersons[0]?.id,
    deputyId: presetDeputyValid ? campaignPreset.deputyId : actionPersons[1]?.id ?? actionPersons[0]?.id,
    infantry: presetInfantry,
    cavalry: presetCavalry,
    navy: campaignPreset ? Math.min(campaignPreset.navy, selectedGarrison.navy) : 0
  };
  const clampComposition = (quantities: Liubiao196Troops): Liubiao196Troops => ({
    infantry: Math.max(0, Math.min(quantities.infantry, selectedGarrison.infantry)),
    cavalry: Math.max(0, Math.min(quantities.cavalry, selectedGarrison.cavalry)),
    navy: Math.max(0, Math.min(quantities.navy, selectedGarrison.navy))
  });
  const campaignComposition = clampComposition(campaignQuantities?.cityId === selectedCity.id ? campaignQuantities : campaignDefaults);
  const transferComposition = clampComposition(transferQuantities?.cityId === selectedCity.id ? transferQuantities
    : { infantry: Math.min(300, selectedGarrison.infantry), cavalry: 0, navy: 0 });
  // Build T without looking at either selected food or treasury stock.
  const campaignFoodRequirements = mapCityViews
    .filter((city) => !campaignNonFoodTargetReason(selectedCity.id, city))
    .map((city) => getLiubiao196CampaignFoodRequirement(state, selectedCity.id, city.id, liubiao196TroopsTotal(campaignComposition)));
  const campaignMinimumRequirement = campaignFoodRequirements.length ? Math.min(...campaignFoodRequirements) : null;
  const campaignFoodRangeReason = liubiao196TroopsTotal(campaignComposition) === 0 ? '兵力为零。'
    : campaignMinimumRequirement === null ? '无符合当前情报、邻接、归属及外交资格的候选目标。'
      : campaignMinimumRequirement > player.resources.food
        ? `最低需求 ${campaignMinimumRequirement.toLocaleString()} 粮草，库存 ${player.resources.food.toLocaleString()}，缺少粮草 ${(campaignMinimumRequirement - player.resources.food).toLocaleString()}。` : null;
  const campaignFoodRangeValid = campaignFoodRangeReason === null;
  // Finite zero is only a disabled placeholder when no interval exists.
  const campaignFoodMin = campaignFoodRangeValid ? campaignMinimumRequirement! : 0;
  const campaignFoodMax = campaignFoodRangeValid ? player.resources.food : 0;
  const campaignFood = campaignFoodRangeValid ? Math.min(campaignFoodMax, Math.max(campaignFoodMin,
    campaignQuantities?.cityId === selectedCity.id && campaignQuantities.food !== null ? campaignQuantities.food
      : Math.max(...campaignFoodRequirements))) : 0;
  const campaignSessionFood = campaignFoodRangeValid ? campaignFood : null;
  const updateCampaignQuantities = (change: Partial<Liubiao196Troops & { food: number }>) =>
    setCampaignQuantities({ cityId: selectedCity.id, ...campaignComposition, food: campaignSessionFood, ...change });
  const updateTransferQuantities = (change: Partial<Liubiao196Troops>) =>
    setTransferQuantities({ cityId: selectedCity.id, ...transferComposition, ...change });
  // Keep the session's effective selection, not an old out-of-range value that
  // could reappear when stock or route requirements later change again.
  useEffect(() => {
    if (actionModal !== 'military' || selectedGarrisonTotal <= 0 || actionPersons.length === 0) return;
    if (!commandMode || militaryAction === 'campaign') {
      setCampaignQuantities((current) => current?.cityId === selectedCity.id
        && current.infantry === campaignComposition.infantry && current.cavalry === campaignComposition.cavalry
        && current.navy === campaignComposition.navy && current.food === campaignSessionFood ? current
        : { cityId: selectedCity.id, ...campaignComposition, food: campaignSessionFood });
    }
    if (!commandMode || militaryAction === 'transfer') {
      setTransferQuantities((current) => current?.cityId === selectedCity.id
        && current.infantry === transferComposition.infantry && current.cavalry === transferComposition.cavalry
        && current.navy === transferComposition.navy ? current : { cityId: selectedCity.id, ...transferComposition });
    }
  }, [actionModal, commandMode, militaryAction, selectedCity.id, selectedGarrisonTotal, actionPersons.length,
    campaignComposition.infantry, campaignComposition.cavalry, campaignComposition.navy, campaignSessionFood,
    transferComposition.infantry, transferComposition.cavalry, transferComposition.navy]);
  const campaignCommander = actionPersons.find((person) => person.id === campaignCommanderId)
    ?? actionPersons.find((person) => person.id === campaignDefaults.commanderId);
  useEffect(() => {
    setCampaignCommanderId(null);
  }, [selectedCityId, actionModal, militaryAction, campaignDefaults.commanderId]);
  const transferTargetPreviews = transferDraft ? state.cities.flatMap((target) => {
    const route = getLiubiao196FriendlyRoute(state, player.id, transferDraft.fromCityId, target.id);
    if (!route) return [];
    const minimumFood = getLiubiao196TransferFoodRequirement(state, liubiao196TroopsTotal(transferDraft), route.days);
    return minimumFood <= player.resources.food ? [{ city: target, route: route.cityIds, days: route.days, minimumFood }] : [];
  }) : [];
  const canOpenInternal = state.gameOutcome === null;
  const openCommand = (mode: NonNullable<typeof commandMode>) => {
    const useSelectedCity = (cityMenu || panelMode === 'city' || actionModal === 'internal' || actionModal === 'military' || campaignDraft || transferDraft)
      && selectedCityCurrent && selectedCity.ownerFactionId === player.id;
    setCommandMode(mode);
    setCityMenu(null);
    setDiplomacyAction(null);
    setCampaignDraft(null);
    setTransferDraft(null);
    setPendingTargetId(null);
    setMessage(mode === 'diplomacy' ? '请选择已知势力。' : '在地图上选择己方城市。');
    setActionModal(mode === 'diplomacy' || useSelectedCity ? mode : null);
    if (mode === 'diplomacy') setSelectedFactionId(player.id);
    setPanelMode(null);
  };
  const submitMapTarget = (cityId: string) => {
    if (transferDraft) {
      const preview = transferTargetPreviews.find((item) => item.city.id === cityId);
      if (!preview) {
        setMessage('请选择己方道路网络内且粮草充足的友军城市，或取消调动。');
        return;
      }
      const targetName = state.cities.find((city) => city.id === cityId)?.name ?? cityId;
      const transferTotal = liubiao196TroopsTotal(transferDraft);
      const moved = dispatch({ type: 'move-garrison', factionId: player.id, fromCityId: transferDraft.fromCityId, targetCityId: cityId, officerId: transferDraft.officerId, infantry: transferDraft.infantry, cavalry: transferDraft.cavalry, navy: transferDraft.navy, food: preview.minimumFood },
        { text: `${transferTotal.toLocaleString()} 守军启程调往${targetName}，${preview.days} 日后抵达，耗粮 ${preview.minimumFood.toLocaleString()}。`, cityId: transferDraft.fromCityId, floater: `调兵 −${transferTotal.toLocaleString()}` });
      if (moved) {
        closeCommands();
        selectCity(cityId);
      }
      return;
    }
    if (!campaignDraft) return;
    const source = state.cities.find((city) => city.id === campaignDraft.fromCityId);
    const target = state.cities.find((city) => city.id === cityId);
    if (!source || !target || target.ownerFactionId === player.id || !liubiao196Roads.some(([from, to]) => from === source.id && to === target.id || to === source.id && from === target.id)) {
      setMessage('请选择与出发城市相邻的敌方城市，或取消出征编组。');
      return;
    }
    if (!campaignTargetPreviews.some((preview) => preview.city.id === target.id)) {
      setMessage('该出征路线所需粮草超出势力库存。');
      return;
    }
    const minimumFood = getLiubiao196CampaignFoodRequirement(state, source.id, target.id, campaignDraft.infantry + campaignDraft.cavalry + campaignDraft.navy);
    if (campaignDraft.food < minimumFood) {
      setMessage(`${target.name}至少需要${minimumFood.toLocaleString()}粮草，请取消编组并调整。`);
      return;
    }
    const campaignTroops = campaignDraft.infantry + campaignDraft.cavalry + campaignDraft.navy;
    const commanderName = state.persons.find((person) => person.id === campaignDraft.commanderId)?.name ?? '';
    const marchDays = campaignTargetPreviews.find((preview) => preview.city.id === target.id)?.days;
    if (dispatch({ type: 'launch-campaign', factionId: player.id, ...campaignDraft, targetCityId: cityId },
      { text: `${commanderName}率 ${campaignTroops.toLocaleString()} 人出征${target.name}，${marchDays} 日后抵达。`, cityId: source.id, floater: `出征 −${campaignTroops.toLocaleString()}` })) {
      closeCommands();
      selectCity(cityId);
    }
  };
  const selectMapCity = (cityId: string, anchor?: HTMLButtonElement) => {
    if (commandMode && (campaignDraft || transferDraft)) {
      if (pendingTargetId === cityId) { submitMapTarget(cityId); return; }
      setPendingTargetId(cityId);
      const targetName = state.cities.find((city) => city.id === cityId)?.name;
      setMessage(`已选定${targetName}：再次点击该城或按“${campaignDraft ? '确认出征' : '确认调兵'}”提交；Esc / 右键重选。`);
      return;
    }
    if (campaignDraft || transferDraft) { submitMapTarget(cityId); return; }
    if (commandMode === 'diplomacy') {
      const target = mapCityViews.find((city) => city.id === cityId);
      if (target?.intelligence.status === 'current') setSelectedFactionId(target.ownerFactionId);
      return;
    }
    if (commandMode) {
      const target = mapCityViews.find((city) => city.id === cityId);
      if (!target || target.ownerFactionId !== player.id || target.intelligence.status !== 'current') return;
      setSelectedCityId(cityId);
      setRecruitment({ cityId, infantry: 600, cavalry: 0 });
      setActionModal(commandMode);
      return;
    }
    if (anchor) {
      cityMenuTriggerRef.current = anchor;
      const bounds = anchor.getBoundingClientRect();
      selectCity(cityId);
      setPanelMode(null);
      setHoveredCityId(null);
      setCityMenu({ cityId, x: bounds.right + 8, y: bounds.top, category: null });
    } else selectCity(cityId);
  };

  const openCityAction = (category: 'internal' | 'military' | 'diplomacy', action: string) => {
    if (!cityMenu) return;
    const city = mapCityViews.find((item) => item.id === cityMenu.cityId);
    if (!city) return;
    setSelectedCityId(city.id);
    setPanelMode(null);
    setCampaignDraft(null);
    setTransferDraft(null);
    setPendingTargetId(null);
    setCommandMode(category);
    setActionModal(category);
    if (category === 'internal' && ['appoint', 'move-person', 'develop-commerce', 'develop-agriculture', 'fortify-city', 'pacify-city', 'levy-tax'].includes(action)) setInternalAction(action as typeof internalAction);
    if (category === 'military' && (action === 'recruit' || action === 'campaign' || action === 'transfer' || action === 'train-troops')) setMilitaryAction(action);
    if (category === 'diplomacy' && (liubiao196DiplomacyActions as readonly string[]).includes(action)) {
      setDiplomacyAction(action as Liubiao196DiplomacyAction);
      setSelectedFactionId(city.ownerFactionId);
    } else setDiplomacyAction(null);
    setCityMenu(null);
    setMessage(category === 'diplomacy' && city.ownerFactionId === player.id ? '请选择外交对象，当前城市已带入。' : `正在办理${city.name}指令，核对后确认。`);
  };

  const commandLockReason = state.gameOutcome
    ? state.gameOutcome.result === 'victory' ? '该局已进入胜利终局，不能继续模拟。' : '该局已进入失败终局，不能继续模拟。'
    : null;
  const shortcutRef = useRef<(event: KeyboardEvent) => void>(() => undefined);
  const spaceConsumedRef = useRef(false);
  shortcutRef.current = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    const target = event.target as HTMLElement | null;
    if (target && (['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName) || target.isContentEditable)) return;
    // 阻断窗口（事件通知、居中对话框、征兵令）打开时不响应全局快捷键
    if (hasBlockingNotification || isMusterModalOpen || (actionModal !== null && commandMode === null)) return;
    const key = event.key.toLowerCase();
    // 停靠指令对话框打开时仍允许 q/w/e 与 ,/. 操作指令，但空格/1/3 不改变时间控制。
    if (commandMode !== null && (key === ' ' || key === '1' || key === '3')) return;
    if (key === ' ') {
      event.preventDefault();
      spaceConsumedRef.current = true;
      setRunning(!running);
      return;
    }
    // R-TIME-005 §7.3：速度键只记录档位，不解除手动暂停；恢复仍由空格切换。
    if (key === '1' || key === '3') { setSpeed(key === '1' ? 1 : 3); return; }
    if ((key === 'q' || key === 'w' || key === 'e') && canIssueCommands) {
      openCommand(key === 'q' ? 'internal' : key === 'w' ? 'military' : 'diplomacy');
      return;
    }
    if ((key === ',' || key === '.') && playerCities.length > 0 && !campaignDraft && !transferDraft && commandMode !== 'diplomacy') {
      const index = playerCities.findIndex((city) => city.id === selectedCityId);
      const next = playerCities[(index + (key === '.' ? 1 : -1) + playerCities.length) % playerCities.length]!;
      selectMapCity(next.id);
    }
  };
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => shortcutRef.current(event);
    // 空格作为暂停键时，阻止松开时触发当前聚焦按钮
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key !== ' ' || !spaceConsumedRef.current) return;
      spaceConsumedRef.current = false;
      event.preventDefault();
    };
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
    };
  }, []);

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
      const restored = deserializeLiubiao196State(saved);
      for (const timer of worldNotificationTimersRef.current.values()) window.clearTimeout(timer);
      worldNotificationTimersRef.current.clear();
      setState(restored);
      closeCommands();
      setIsMusterModalOpen(false);
      setMessage(`已读取槽位 ${slot}。`);
    } catch (error) { setMessage(`读取失败：${error instanceof Error ? error.message : '未知错误'}`); }
  };

  return (
    <main className="app-shell">
      <div className="hud liubiao196-shell">
        <header className="topbar" aria-label="刘表势力状态">
          <div className="topbar-brand">
            <button className="country-seal" type="button" aria-label="打开刘表势力面板" onClick={() => openFactionPanel()}>刘</button>
            <div><span className="campaign-kicker">汉末群雄 · 建安元年</span><h1>三国志：刘表 196</h1><span className="muted">玩家控制固定势力 · 君主按 NPC 规则运行</span></div>
          </div>
          <dl className="topbar-ledger stats">
            <div><dt>势力</dt><dd>{player.name}</dd></div>
            <div className="ledger-resource"><dt>黄金</dt><dd>{player.resources.gold.toLocaleString()}</dd>
              {resourceDeltas.gold && <span key={resourceDeltas.gold.key} className={`resource-delta ${resourceDeltas.gold.value > 0 ? 'is-up' : 'is-down'}`} aria-hidden="true">{resourceDeltas.gold.value > 0 ? '+' : ''}{resourceDeltas.gold.value.toLocaleString()}</span>}</div>
            <div className="ledger-resource"><dt>粮草</dt><dd>{player.resources.food.toLocaleString()}</dd>
              {resourceDeltas.food && <span key={resourceDeltas.food.key} className={`resource-delta ${resourceDeltas.food.value > 0 ? 'is-up' : 'is-down'}`} aria-hidden="true">{resourceDeltas.food.value > 0 ? '+' : ''}{resourceDeltas.food.value.toLocaleString()}</span>}</div>
            <div><dt>郡县</dt><dd>{playerCities.length}</dd></div>
            <div><dt>声望</dt><dd>{playerMeasure.reputation}</dd></div>
            <div><dt>稳定度</dt><dd>{playerMeasure.stability}</dd></div>
          </dl>
          <div className="topbar-tools">
            <div className="time-controls" role="group" aria-label="时间控制">
              <strong className="game-date">建安 {state.date.year}年 {state.date.month}月 {state.date.day}日</strong>
                <span className={`run-state${isRunning ? ' is-running' : ''}`}>{state.gameOutcome ? '已结束' : isRunning ? '进行中' : '已暂停'}</span>
                <button ref={pauseButtonRef} className="play-toggle" type="button" aria-pressed={!isRunning} aria-keyshortcuts="Space" title="快捷键 空格" disabled={state.gameOutcome !== null} onClick={() => setRunning(false)}>暂停</button>
              <button type="button" aria-pressed={isRunning && speed === 1} aria-keyshortcuts="1" title="快捷键 1" disabled={state.gameOutcome !== null} onClick={() => setSpeed(1)}>1×</button>
              <button type="button" aria-pressed={isRunning && speed === 3} aria-keyshortcuts="3" title="快捷键 3" disabled={state.gameOutcome !== null} onClick={() => setSpeed(3)}>3×</button>
            </div>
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
        <section className="objective-panel" role="region" aria-label="胜利条件与阶段目标">
          <h2>胜利条件与阶段目标</h2>
          <dl className="objective-conditions">
            <div><dt>统一胜利</dt><dd>据有全部 {liubiao196WorldCityIds.length} 城 · 当前 {playerCities.length}/{liubiao196WorldCityIds.length}</dd></div>
            <div><dt>外交胜利</dt><dd>其余存续势力全部结盟 · 当前 {alliedOtherFactions.length}/{survivingOtherFactions.length}</dd></div>
            <div><dt>失败条件</dt><dd>玩家城池归零 · 当前 {playerCities.length} 城</dd></div>
          </dl>
          {playerIsVassal && <p className="objective-vassal-note" role="status">玩家为附庸，胜利判定暂不生效。</p>}
          <div className="stage-goal-list" aria-label="阶段目标">
            {state.stageGoals.map((goal) => <p key={goal.region}>
              {provinceNames[goal.region]}全境：据有 {goal.progress}/{goal.total} · {goal.status === 'achieved' ? '已达成' : '未达成'}
            </p>)}
          </div>
        </section>
        {state.gameOutcome && <section className="game-outcome" role="alert"
          aria-label={state.gameOutcome.result === 'victory' ? '游戏胜利终局' : '游戏失败终局'}>
          <h2>{state.gameOutcome.result === 'victory' ? '游戏胜利' : '游戏失败'}</h2>
          {state.gameOutcome.result === 'victory' ? <>
            <p>{state.gameOutcome.reason === 'unification' ? '统一胜利：玩家据有全部权威城市目录中的城池。' : '外交胜利：其余存续势力均与玩家结盟。'}</p>
            <p>达成日期：{state.gameOutcome.date.year}年{state.gameOutcome.date.month}月{state.gameOutcome.date.day}日。该局已结束，不能继续推进。</p>
          </> : <p>玩家势力失去了最后一座城池。该局已结束，不能继续推进。</p>}
        </section>}

        <nav className="commandbar" aria-label="常驻指令栏">
          <div className="commandbar-categories">
            <span>势力指令</span>
            <button type="button" aria-pressed={commandMode === 'internal'} aria-keyshortcuts="Q" title="快捷键 Q" disabled={!canOpenInternal || state.gameOutcome !== null} onClick={() => openCommand('internal')}>内政<kbd aria-hidden="true">Q</kbd></button>
            <button type="button" aria-pressed={commandMode === 'military'} aria-keyshortcuts="W" title="快捷键 W" disabled={!canIssueCommands || state.gameOutcome !== null} onClick={() => openCommand('military')}>军事<kbd aria-hidden="true">W</kbd></button>
            <button type="button" aria-pressed={commandMode === 'diplomacy'} aria-keyshortcuts="E" title="快捷键 E" disabled={!canIssueCommands || state.gameOutcome !== null} onClick={() => openCommand('diplomacy')}>外交<kbd aria-hidden="true">E</kbd></button>
            {commandMode && <button type="button" aria-keyshortcuts="Escape" title="Esc 逐级后退" onClick={closeCommands}>取消指令</button>}
            {commandLockReason && <span className="command-lock-reason" role="note">{commandLockReason}</span>}
            <span className="commandbar-hint">{commandMode
              ? (campaignDraft || transferDraft ? '点地图目标 → 再点一次确认 · Esc / 右键后退一步' : commandMode === 'diplomacy' ? '选择势力后发出提议 · Esc 退出' : '点地图己方城 · , . 切换城市 · Esc 退出')
              : '空格 暂停/继续 · 1 / 3 速度 · 滚轮缩放 · 拖动平移'}</span>
          </div>
          {commandMode === 'internal' && <div className="commandbar-actions" role="group" aria-label="内政动作">
            {([{ id: 'appoint', label: '任命太守' }, { id: 'move-person', label: '势力内人物调动' }, { id: 'develop-commerce', label: '发展商业' }, { id: 'develop-agriculture', label: '发展农业' }, { id: 'fortify-city', label: '修筑城防' }, { id: 'pacify-city', label: '安民' }, { id: 'levy-tax', label: '临时征税' }] as const)
              .filter((action) => canIssueCommands || action.id.startsWith('develop-') || ['fortify-city', 'pacify-city', 'levy-tax'].includes(action.id))
              .filter((action) => !selectedCityHasIncumbentGovernor || !action.id.startsWith('develop-'))
              .map((action) =>
              <button type="button" key={action.id} aria-pressed={internalAction === action.id} onClick={() => setInternalAction(action.id)}>{action.label}</button>)}
          </div>}
          {commandMode === 'military' && <div className="commandbar-actions" role="group" aria-label="军事动作">
            {([{ id: 'recruit', label: '征兵' }, { id: 'campaign', label: '出征' }, { id: 'transfer', label: '调兵' }, { id: 'train-troops', label: '训练守军' }] as const).map((action) =>
              <button type="button" key={action.id} aria-pressed={militaryAction === action.id} onClick={() => { setMilitaryAction(action.id); setCampaignDraft(null); setTransferDraft(null); setPendingTargetId(null); if (actionModal || campaignDraft || transferDraft) setActionModal('military'); }}>{action.label}</button>)}
          </div>}
        </nav>

        <div className={`hud-body liubiao196-body${commandMode ? ' has-command-panel' : ''}`}>
          {commandMode && actionModal === null && <ActionDialog title={commandMode === 'internal' ? '内政指令' : '军事指令'} docked onClose={closeCommands}>
            {campaignDraft || transferDraft ? <>
              <p>出发城：{state.cities.find((city) => city.id === (campaignDraft?.fromCityId ?? transferDraft?.fromCityId))?.name}</p>
              <p>兵力：{campaignDraft ? campaignDraft.infantry + campaignDraft.cavalry + campaignDraft.navy : transferDraft ? liubiao196TroopsTotal(transferDraft) : null}</p>
              {campaignDraft && (() => {
                const origin = state.cities.find((city) => city.id === campaignDraft.fromCityId);
                const commander = state.persons.find((person) => person.id === campaignDraft.commanderId);
                return origin && commander
                  ? <p>出发城疲劳度 {origin.campaignFatigue} · 预计出发士气 {getLiubiao196CampaignDepartureMorale(origin, commander)}</p>
                  : null;
              })()}
              <p role="status">{pendingTargetId ? `目标：${state.cities.find((city) => city.id === pendingTargetId)?.name}（再次点击该城也可确认）` : campaignDraft ? '请选择相邻敌城。' : '请选择可达的己方城市。'}</p>
              {campaignTargetFoodShortages.length > 0 && <section className="disabled-reason" role="status" aria-label="粮草不足的出征目标">
                <strong>粮草不足的出征目标</strong>
                {campaignTargetFoodShortages.map(({ city, reason }) => <p key={city.id}>{city.name}：{reason}</p>)}
              </section>}
              {pendingTargetId && <p>行军 {campaignTargetPreviews.find((preview) => preview.city.id === pendingTargetId)?.days ?? transferTargetPreviews.find((preview) => preview.city.id === pendingTargetId)?.days} 日 · 粮草 {campaignDraft?.food ?? transferTargetPreviews.find((preview) => preview.city.id === pendingTargetId)?.minimumFood}</p>}
              <button className="province-action" type="button" disabled={!pendingTargetId} onClick={() => { if (pendingTargetId) submitMapTarget(pendingTargetId); }}>{campaignDraft ? '确认出征' : '确认调兵'}</button>
              <button className="province-action" type="button" onClick={() => { setCampaignDraft(null); setTransferDraft(null); setPendingTargetId(null); setActionModal('military'); }}>返回编组</button>
            </> : <p role="status">请在地图上选择己方城市，或从下方选择。</p>}
            {!campaignDraft && !transferDraft && <div className="panel-target-list">{playerCities.map((city) => <button type="button" key={city.id} onClick={() => selectMapCity(city.id)}>{city.name}</button>)}</div>}
            <p className="command-modal-status" role="status">{message}</p>
          </ActionDialog>}
          {(actionModal === 'internal' || actionModal === 'military') && selectedCityCurrent && selectedCity.ownerFactionId === player.id && <ActionDialog title={`${selectedCity.name}${actionModal === 'internal' ? '内政' : '军事'}`} docked={commandMode !== null} onClose={closeCommands}><Fragment key={selectedCity.id}>
            {actionModal === 'military' && !commandMode && <div className="commandbar-actions" role="group" aria-label="军事快捷动作">
              {([{ id: 'recruit', label: '征兵' }, { id: 'campaign', label: '出征' }, { id: 'transfer', label: '调兵' }, { id: 'train-troops', label: '训练守军' }] as const).map((action) =>
                <button type="button" key={action.id} aria-pressed={militaryAction === action.id} onClick={() => setMilitaryAction(action.id)}>{action.label}</button>)}
            </div>}
            {actionModal === 'military' && ((!commandMode && militaryAction !== 'train-troops') || militaryAction === 'recruit') && <form className="panel-form" onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              const { infantry, cavalry } = recruitmentForSelectedCity;
              dispatch({ type: 'recruit', factionId: player.id, cityId: selectedCity.id, infantry, cavalry, officerId: String(values.get('officer')) },
                { text: `${selectedCity.name}征得步军 ${infantry.toLocaleString()}、马军 ${cavalry.toLocaleString()}，耗费黄金、粮草各 ${(infantry + cavalry * 3).toLocaleString()}。`, cityId: selectedCity.id, floater: `+${(infantry + cavalry).toLocaleString()} 兵` });
            }}>
              <strong>征兵</strong>
              <div className="recruitment-slider">
                <label htmlFor="recruit-infantry">步军 <output htmlFor="recruit-infantry">{recruitmentInfantry.toLocaleString()} 人</output></label>
                <input id="recruit-infantry" aria-label="步军" name="infantry" type="range" min="0" max={recruitmentInfantryMax} step="1" value={recruitmentInfantry} disabled={recruitmentInfantryMax === 0} onChange={(event) => setRecruitment({ ...recruitmentForSelectedCity, infantry: Math.min(recruitmentInfantryMax, Math.max(0, Number(event.target.value))) })} />
                <div className="muster-slider-bounds"><span>0</span><span>最多 {recruitmentInfantryMax.toLocaleString()} 人</span></div>
              </div>
              <div className="recruitment-slider">
                <label htmlFor="recruit-cavalry">马军 <output htmlFor="recruit-cavalry">{recruitmentCavalry.toLocaleString()} 人</output></label>
                <input id="recruit-cavalry" aria-label="马军" name="cavalry" type="range" min="0" max={recruitmentCavalryMax} step="1" value={recruitmentCavalry} disabled={recruitmentCavalryMax === 0} onChange={(event) => setRecruitment({ ...recruitmentForSelectedCity, cavalry: Math.min(recruitmentCavalryMax, Math.max(0, Number(event.target.value))) })} />
                <div className="muster-slider-bounds"><span>0</span><span>最多 {recruitmentCavalryMax.toLocaleString()} 人</span></div>
              </div>
              <p className="recruit-preview" role="status">
                消耗：黄金 {recruitmentCost.toLocaleString()} · 粮草 {recruitmentCost.toLocaleString()}
              </p>
              <details className="recruitment-details">
                <summary>征兵详情</summary>
                <p className="city-province-note">共用国库：黄金 {player.resources.gold.toLocaleString()} · 粮草 {player.resources.food.toLocaleString()}。步军每人各耗 1，马军每人各耗 3；滑条已按钱粮与剩余动员人数限额。</p>
                <p className="city-province-note">动员 {selectedCity.mobilizedPopulationPercent.toFixed(1)}% → {projectedMobilizedPopulationPercent.toFixed(1)}% / 上限 {liubiao196MaxMobilizedPopulationPercent}% · 还可征 {recruitmentCapacity.toLocaleString()} 人</p>
                <p className="city-province-note">治安 {getLiubiao196CityPublicOrder(selectedCity, frontierTensionActive)} → {getLiubiao196CityPublicOrder(projectedCityState, frontierTensionActive)} · 人口月增长 {getLiubiao196CityMonthlyPopulationGrowthRate(selectedCity, frontierTensionActive).toFixed(2)}% → {getLiubiao196CityMonthlyPopulationGrowthRate(projectedCityState, frontierTensionActive).toFixed(2)}%</p>
              </details>
              <label>执行人物 <select name="officer" disabled={actionPersons.length === 0}>{actionPersons.length === 0 && <option value="">本城无可用武将</option>}{actionPersons.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
              {!recruitmentValid && <p className="disabled-reason" id="recruit-disabled-reason" role="status">{actionPersons.length === 0 ? '本城无可用武将，请先调入武将。'
                : recruitmentCapacity === 0 ? '无法征兵：本城已达动员上限。'
                : recruitmentBudget === 0 ? '无法征兵：黄金或粮草不足。'
                : recruitmentTotal <= 0 ? '无法征兵：请拖动滑条选择征兵数量。'
                : recruitmentTotal > recruitmentCapacity ? `无法征兵：超过本城剩余动员上限，最多还可征 ${recruitmentCapacity.toLocaleString()} 人。`
                  : `无法征兵：需黄金、粮草各 ${recruitmentCost.toLocaleString()}，现有黄金 ${player.resources.gold.toLocaleString()}、粮草 ${player.resources.food.toLocaleString()}。`}</p>}
              <button className="province-action" type="submit" disabled={!recruitmentValid} aria-describedby={recruitmentValid ? undefined : 'recruit-disabled-reason'}>确认征兵</button>
            </form>}
            {actionModal === 'internal' && (!commandMode || internalAction === 'appoint') && (appointableCityOfficers.length > 0 ? <form className="panel-form" onSubmit={(event) => {
              event.preventDefault();
              const personId = String(new FormData(event.currentTarget).get('person'));
              const appointee = appointableCityOfficers.find((person) => person.id === personId);
              dispatch({ type: 'appoint', factionId: player.id, cityId: selectedCity.id, personId, office: 'administrator' },
                { text: `已任命${appointee?.name ?? ''}为${selectedCity.name}太守。`, cityId: selectedCity.id, floater: `${appointee?.name ?? ''} 任太守` });
            }}>
              <strong>任命太守</strong><label>人物 <select name="person">{appointableCityOfficers.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
              <button className="province-action" type="submit">确认任命</button>
            </form> : <p className="city-province-note">本城没有可任命的本方人物。</p>)}
            {actionModal === 'internal' && commandMode === 'internal' && !selectedCityHasIncumbentGovernor
              && (internalAction === 'develop-commerce' || internalAction === 'develop-agriculture') && <form className="panel-form" aria-label={developmentKind === 'commerce' ? '发展商业表单' : '发展农业表单'} onSubmit={(event) => {
              event.preventDefault();
              const officerId = String(new FormData(event.currentTarget).get('developmentOfficer'));
              const type = developmentKind === 'commerce' ? 'develop-commerce' : 'develop-agriculture';
              dispatch({ type, factionId: player.id, cityId: selectedCity.id, officerId });
            }}>
              <strong>{developmentKind === 'commerce' ? '发展商业' : '发展农业'}</strong>
              <p role="status">执行者：{developmentOfficers.find((officer) => officer.id === playerCharacter?.id)?.name ?? developmentOfficers[0]?.name ?? '无合格执行者'}</p>
              <p role="status">当前等级 {developmentLevel} → 目标等级 {developmentTargetLevel}</p>
              <p role="status">成本：黄金 {developmentCost}</p>
              <p role="status">冷却剩余 {developmentCooldown} 日 · 本项冷却 {developmentParams.cooldownDays} 日</p>
              <p role="status">当前等级的实际下月收入预览：预计金 {developmentCurrentYields?.gold ?? 0} / 月 · 粮 {developmentCurrentYields?.food ?? 0} / 月（下月月初结算，本次操作当天不结算收入）</p>
              {developmentTargetYields && <p role="status">本次若成功升级的假设下月收入：预计金 {developmentTargetYields.gold} / 月 · 粮 {developmentTargetYields.food} / 月</p>}
              <label>执行人物 <select name="developmentOfficer" defaultValue={developmentOfficers.find((officer) => officer.id === playerCharacter?.id)?.id ?? developmentOfficers[0]?.id ?? ''} disabled={developmentOfficers.length === 0}>{developmentOfficers.length === 0 && <option value="">无合格执行者</option>}{developmentOfficers.map((officer) => <option key={officer.id} value={officer.id}>{officer.name}{officer.id === player.rulerPersonId ? ' · 君主' : officer.office === 'administrator' ? ' · 太守' : ''}</option>)}</select></label>
              {developmentBlockReason && <p className="disabled-reason" role="status" id="development-disabled-reason">{developmentBlockReason}</p>}
              <button className="province-action" type="submit" disabled={developmentBlockReason !== null} aria-describedby={developmentBlockReason ? 'development-disabled-reason' : undefined}>确认{developmentKind === 'commerce' ? '发展商业' : '发展农业'}</button>
            </form>}
            {actionModal === 'internal' && commandMode === 'internal' && internalAction === 'fortify-city' && <form className="panel-form" aria-label="修筑城防表单" onSubmit={(event) => {
              event.preventDefault();
              const officerId = String(new FormData(event.currentTarget).get('fortifyOfficer'));
              dispatch({ type: 'fortify-city', factionId: player.id, cityId: selectedCity.id, officerId });
            }}>
              <strong>修筑城防</strong>
              <p role="status">执行者：{fortifyOfficers.find((officer) => officer.id === playerCharacter?.id)?.name ?? fortifyOfficers[0]?.name ?? '无合格执行者'}</p>
              <p role="status">当前城防 {fortifyLevel} → 目标城防 {fortifyTarget}</p>
              <p role="status">成本：黄金 {fortifyParams.costGold} · 粮草 {fortifyParams.costFood}</p>
              <p role="status">冷却剩余 {fortifyCooldown} 日 · 本项冷却 {fortifyParams.cooldownDays} 日</p>
              <label>执行人物 <select name="fortifyOfficer" defaultValue={fortifyOfficers.find((officer) => officer.id === playerCharacter?.id)?.id ?? fortifyOfficers[0]?.id ?? ''} disabled={fortifyOfficers.length === 0}>{fortifyOfficers.length === 0 && <option value="">无合格执行者</option>}{fortifyOfficers.map((officer) => <option key={officer.id} value={officer.id}>{officer.name}{officer.id === player.rulerPersonId ? ' · 君主' : officer.office === 'administrator' ? ' · 太守' : ''}</option>)}</select></label>
              {fortifyBlockReason && <p className="disabled-reason" role="status" id="fortify-disabled-reason">{fortifyBlockReason}</p>}
              <button className="province-action" type="submit" disabled={fortifyBlockReason !== null} aria-describedby={fortifyBlockReason ? 'fortify-disabled-reason' : undefined}>确认修筑城防</button>
            </form>}
            {actionModal === 'internal' && commandMode === 'internal' && civicAction && civicCity && civicPreview && <form className="panel-form" aria-label={civicAction === 'pacify-city' ? '安民表单' : '临时征税表单'} onSubmit={(event) => {
              event.preventDefault();
              const officerId = String(new FormData(event.currentTarget).get('civicOfficer'));
              dispatch(civicAction === 'pacify-city'
                ? { type: 'pacify-city', factionId: player.id, cityId: selectedCity.id, officerId }
                : { type: 'levy-tax', factionId: player.id, cityId: selectedCity.id, officerId });
            }}>
              <strong>{civicAction === 'pacify-city' ? '安民' : '临时征税'}</strong>
              <p role="status">治安 {getLiubiao196CityPublicOrder(civicCity, frontierTensionActive)} → {civicPreview.publicOrder}</p>
              <p role="status">民生修正 {civicCity.welfare} → {civicPreview.welfare}</p>
              <p role="status">{civicAction === 'levy-tax' ? `收益：${civicPreview.resourceAmount} 金（计入势力共同库存）`
                : `成本：金钱 ${civicPreview.resourceAmount} · 粮草 ${civicPreview.foodAmount}`}</p>
              <p role="status">冷却剩余 {civicCooldown} 日 · 本项冷却 {civicAction === 'levy-tax' ? liubiao196CivicParams.levyCooldownDays : liubiao196CivicParams.pacifyCooldownDays} 日</p>
              <label>执行人物 <select name="civicOfficer" defaultValue={civicOfficers.find((officer) => officer.id === playerCharacter?.id)?.id ?? civicOfficers[0]?.id ?? ''} disabled={civicOfficers.length === 0}>{civicOfficers.length === 0 && <option value="">无合格执行者</option>}{civicOfficers.map((officer) => <option key={officer.id} value={officer.id}>{officer.name}{officer.id === player.rulerPersonId ? ' · 君主' : officer.office === 'administrator' ? ' · 太守' : ''}</option>)}</select></label>
              {civicBlockReason && <p className="disabled-reason" role="status" id="civic-disabled-reason">{civicBlockReason}</p>}
              <button className="province-action" type="submit" disabled={civicBlockReason !== null} aria-describedby={civicBlockReason ? 'civic-disabled-reason' : undefined}>{civicAction === 'pacify-city' ? '确认安民' : '确认征税'}</button>
            </form>}
            {actionModal === 'military' && militaryAction === 'train-troops' && <form className="panel-form" aria-label="训练守军表单" onSubmit={(event) => {
              event.preventDefault();
              const officerId = String(new FormData(event.currentTarget).get('officer'));
              dispatch({ type: 'train-troops', factionId: player.id, cityId: selectedCity.id, officerId },
                { text: `${selectedCity.name}训练守军完成。`, cityId: selectedCity.id, floater: `训练度 +${trainingParams.increment}` });
            }}>
              <strong>训练守军 · [推断]</strong>
              <p role="status">当前训练度 {trainingCity?.training ?? 0} / {trainingParams.max} [推断]</p>
              <p role="status">本次提升 +{trainingParams.increment} [推断]（达上限将钳制至 {trainingParams.max} [推断]）</p>
              <p role="status">冷却剩余 {trainingCooldown} 日 · 同城 {trainingParams.cooldownDays} 日冷却 [推断]</p>
              <p role="status">成本：黄金 {trainingParams.costGold} [推断] · 粮草 {trainingParams.costFood} [推断]</p>
              <label>执行人物 <select name="officer" disabled={trainingOfficers.length === 0}>{trainingOfficers.length === 0 && <option value="">无合格执行者</option>}{trainingOfficers.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
              {trainingBlockReason && <p className="disabled-reason" role="status" id="train-disabled-reason">{trainingBlockReason}</p>}
              <button className="province-action" type="submit" disabled={trainingBlockReason !== null} aria-describedby={trainingBlockReason ? 'train-disabled-reason' : undefined}>确认训练</button>
            </form>}
            {actionModal === 'internal' && (!commandMode || internalAction === 'move-person') && (movableCityOfficers.length > 0 && personMoveDestinations.length > 0 ? <form className="panel-form" onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              const personId = String(values.get('traveler'));
              const targetCityId = String(values.get('destination'));
              const destination = personMoveDestinations.find((item) => item.city.id === targetCityId);
              const traveler = movableCityOfficers.find((person) => person.id === personId);
              if (!destination || !traveler) { setMessage('请选择当前驻守人物和可达的己方城市。'); return; }
              dispatch({ type: 'move-person', factionId: player.id, personId, targetCityId },
                { text: `${traveler.name}已启程前往${destination.city.name}，预计${destination.days}日抵达。`, cityId: selectedCity.id, floater: `${traveler.name} 启程` });
            }}>
              <strong>势力内调动人物</strong>
              <p className="city-province-note">从己方城市名册调动合格人物，这是势力治理命令，不是玩家个人移动。</p>
              <label>调动人物 <select name="traveler">{movableCityOfficers.map((person) => <option key={person.id} value={person.id}>{person.name}{person.office === 'administrator' ? ' · 太守卸任' : ''}</option>)}</select></label>
              <label>目的城 <select name="destination">{personMoveDestinations.map((destination) => {
                const routeNames = destination.route.map((cityId) => state.cities.find((city) => city.id === cityId)?.name ?? cityId);
                return <option key={destination.city.id} value={destination.city.id}>{destination.city.name} · 路线 {routeNames.join(' → ')} · {destination.days}日</option>;
              })}</select></label>
              <button className="province-action" type="submit">启程调动</button>
            </form> : commandMode && <p role="status">本城没有可调动人物或可达的己方城市。</p>)}
            {commandMode && actionModal === 'internal' && <p className="city-province-note">点击地图上的另一座己方城市可继续办理。</p>}
            {actionModal === 'military' && ((!commandMode && militaryAction !== 'train-troops') || militaryAction === 'transfer') && (selectedGarrisonTotal > 0 && actionPersons.length > 0 ? <form className="panel-form" onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              const { infantry, cavalry, navy } = transferComposition;
              const composition: Liubiao196Troops = { infantry, cavalry, navy };
              if (![infantry, cavalry, navy].every((value) => Number.isInteger(value) && value >= 0)
                || liubiao196TroopsTotal(composition) <= 0
                || infantry > selectedGarrison.infantry || cavalry > selectedGarrison.cavalry || navy > selectedGarrison.navy) {
                setMessage(`调动编组必须按兵种分别不超过本城可调守军：步军 ${selectedGarrison.infantry.toLocaleString()}、马军 ${selectedGarrison.cavalry.toLocaleString()}、水军 ${selectedGarrison.navy.toLocaleString()}。`);
                return;
              }
              setCampaignDraft(null);
              setPendingTargetId(null);
              setTransferDraft({ fromCityId: selectedCity.id, officerId: String(values.get('officer')), infantry, cavalry, navy });
              setActionModal(null);
              setMessage(`已从${selectedCity.name}编组，请在地图上选择己方道路网络内的友军城市。`);
            }}>
              <strong>调动守军 · 可调步 {selectedGarrison.infantry.toLocaleString()} / 骑 {selectedGarrison.cavalry.toLocaleString()} / 水 {selectedGarrison.navy.toLocaleString()}</strong>
              <label>执行人物 <select name="officer">{actionPersons.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
              {(['infantry', 'cavalry', 'navy'] as const).map((kind, index) => <QuantityRange key={kind}
                id={`transfer-${kind}`} name={`transfer${kind[0]!.toUpperCase()}${kind.slice(1)}`}
                label={`调兵${['步军', '马军', '水军'][index]}`} value={transferComposition[kind]} max={selectedGarrison[kind]}
                onChange={(value) => updateTransferQuantities({ [kind]: value })} />)}
              <p className="recruit-preview">调兵合计 {liubiao196TroopsTotal(transferComposition).toLocaleString()} 人</p>
              {(selectedGarrison.infantry === 0 || selectedGarrison.cavalry === 0 || selectedGarrison.navy === 0) && <p className="disabled-reason" role="status">零库存兵种不可选：步军 {selectedGarrison.infantry.toLocaleString()}、马军 {selectedGarrison.cavalry.toLocaleString()}、水军 {selectedGarrison.navy.toLocaleString()}；各兵种上限分别取本城对应兵种可调守军。</p>}
              <button className="province-action" type="submit" disabled={liubiao196TroopsTotal(transferComposition) === 0}>选择友军目的地</button>
            </form> : <p role="status">{actionPersons.length === 0 ? '本城无可用武将，请先调入武将。' : '当前没有可调动守军，请先征募。'}</p>)}
            {actionModal === 'military' && ((!commandMode && militaryAction !== 'train-troops') || militaryAction === 'campaign') && (selectedGarrisonTotal > 0 && actionPersons.length > 0 ? <form className="panel-form" onSubmit={(event) => {
              event.preventDefault();
              const values = new FormData(event.currentTarget);
              const { infantry, cavalry, navy } = campaignComposition;
              const food = campaignFood;
              const composition: Liubiao196Troops = { infantry, cavalry, navy };
              const troops = liubiao196TroopsTotal(composition);
              if (!campaignFoodRangeValid) { setMessage(`无合法范围：${campaignFoodRangeReason}`); return; }
              if (!Number.isInteger(food) || food < campaignFoodMin || food > player.resources.food
                || ![infantry, cavalry, navy].every((value) => Number.isInteger(value) && value >= 0)
                || troops <= 0
                || infantry > selectedGarrison.infantry || cavalry > selectedGarrison.cavalry || navy > selectedGarrison.navy) {
                setMessage(`出征编组必须按兵种分别不超过本城可调守军：步军 ${selectedGarrison.infantry.toLocaleString()}、马军 ${selectedGarrison.cavalry.toLocaleString()}、水军 ${selectedGarrison.navy.toLocaleString()}；粮草需为正整数且不超过国库。`);
                return;
              }
              setTransferDraft(null);
              setPendingTargetId(null);
              setCampaignPreset({ commanderId: String(values.get('commander')), deputyId: String(values.get('deputy')), infantry, cavalry, navy });
              setCampaignDraft({ fromCityId: selectedCity.id, commanderId: String(values.get('commander')), deputyId: String(values.get('deputy')), infantry, cavalry, navy, food });
              setActionModal(null);
              setMessage(`已从${selectedCity.name}编组，请在地图上选择相邻敌方城市。`);
            }}>
              <strong>出征 · 可调守军 {selectedGarrisonTotal.toLocaleString()}（步 {selectedGarrison.infantry.toLocaleString()} / 骑 {selectedGarrison.cavalry.toLocaleString()} / 水 {selectedGarrison.navy.toLocaleString()}） · 粮草按目标路线计算</strong>
              {trainingCity && campaignCommander && <p className="city-province-note" data-testid="campaign-fatigue-preview">
                出发城疲劳度 {trainingCity.campaignFatigue} · 预计出发士气 {getLiubiao196CampaignDepartureMorale(
                  trainingCity, campaignCommander
                )}
              </p>}
              <label>主将 <select name="commander" value={campaignCommander?.id ?? ''} onChange={(event) => setCampaignCommanderId(event.target.value)}>{actionPersons.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
              <label>副将 <select name="deputy" defaultValue={campaignDefaults.deputyId}>{actionPersons.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>
              {(['infantry', 'cavalry', 'navy'] as const).map((kind, index) => <QuantityRange key={kind}
                id={`campaign-${kind}`} name={kind} label={`出征${['步军', '马军', '水军'][index]}`}
                value={campaignComposition[kind]} max={selectedGarrison[kind]}
                onChange={(value) => updateCampaignQuantities({ [kind]: value })} />)}
              <p className="recruit-preview">出征合计 {liubiao196TroopsTotal(campaignComposition).toLocaleString()} 人</p>
              {(selectedGarrison.infantry === 0 || selectedGarrison.cavalry === 0 || selectedGarrison.navy === 0) && <p className="disabled-reason" role="status">零库存兵种不可选：步军 {selectedGarrison.infantry.toLocaleString()}、马军 {selectedGarrison.cavalry.toLocaleString()}、水军 {selectedGarrison.navy.toLocaleString()}；各兵种上限分别取本城对应兵种可调守军。</p>}
              <QuantityRange id="campaign-food" name="food" label="粮草" unit="粮草" min={campaignFoodMin}
                max={campaignFoodMax} value={campaignFood} disabled={!campaignFoodRangeValid} onChange={(food) => updateCampaignQuantities({ food })} />
              {!campaignFoodRangeValid && <p className="disabled-reason" role="status" aria-label="携粮无合法范围">无合法范围：{campaignFoodRangeReason}</p>}
              {campaignPreset && <p className="city-province-note">已沿用上次编组，可直接提交。</p>}
              <button className="province-action" type="submit" disabled={!campaignFoodRangeValid}>编组并选择地图目标</button>
            </form> : <section className="panel-form" aria-label="出征">
              <strong>出征</strong>
              {actionPersons.length === 0 ? <p className="city-province-note" role="status">本城无可用武将，请先调入武将。</p> : selectedGarrisonTotal <= 0 ? <>
                <p className="city-province-note" role="status">当前没有可出征的可调守军。先征募守军，再返回此处编组。</p>
                <button className="province-action" type="button" onClick={() => { if (commandMode) setCommandMode('military'); setMilitaryAction('recruit'); setActionModal('military'); }}>前往征兵</button>
              </> : null}
            </section>)}
            </Fragment><p className="command-modal-status" role="status">{message}</p>
          </ActionDialog>}
          {actionModal === 'diplomacy' && <ActionDialog title={`${selectedFaction.name}外交`} docked={commandMode !== null} onClose={closeCommands}>
            {selectedFaction.id === player.id ? <div className="panel-target-list">{state.factions.filter((faction) => faction.id !== player.id && currentlyKnownFactionIds.has(faction.id)).map((faction) => <button type="button" key={faction.id} onClick={() => setSelectedFactionId(faction.id)}><i style={{ backgroundColor: factionColor[faction.id] }} />{faction.name}<span aria-hidden="true">›</span></button>)}</div> : <>
              <button className="province-action" type="button" onClick={() => setSelectedFactionId(player.id)}>选择其他势力</button>
              {liubiao196DiplomacyActions.filter((action) => !diplomacyAction || action === diplomacyAction).map((action) => {
                const preview = getLiubiao196ProposalPreview(state, selectedFaction.id, action);
                return <Fragment key={action}>
                  <button className="province-action" type="button" disabled={!canIssueCommands || !preview.available} title={preview.disabledReason ?? `向${selectedFaction.name}提出${preview.label}`} aria-description={preview.disabledReason ?? undefined} onClick={() => {
                    if (dispatch({ type: 'propose-diplomacy', fromFactionId: player.id, toFactionId: selectedFaction.id, action },
                      { text: `已向${selectedFaction.name}提出${preview.label}，回复见右侧“外交文书”。` })) closeCommands();
                  }}>提出{preview.label}</button>
                  {!preview.available && <span className="disabled-reason">{preview.label}：{preview.disabledReason}</span>}
                </Fragment>;
              })}
              {(['gift', 'break-treaty'] as const).map((action) => {
                const preview = getLiubiao196InstantDiplomacyPreview(state, action, selectedFaction.id);
                return <Fragment key={action}>
                  <button className="province-action" type="button" disabled={!canIssueCommands || !preview.available}
                    title={preview.disabledReason ?? `对${selectedFaction.name}办理${preview.label}`}
                    aria-description={preview.disabledReason ?? undefined}
                    onClick={() => {
                      const command = action === 'gift'
                        ? { type: 'gift-diplomacy' as const, fromFactionId: player.id, toFactionId: selectedFaction.id }
                        : { type: 'break-treaty' as const, fromFactionId: player.id, toFactionId: selectedFaction.id };
                      if (dispatch(command, { text: `已对${selectedFaction.name}办理${preview.label}。` })) closeCommands();
                    }}>{preview.label}</button>
                  {action === 'gift' && <span className="city-province-note" role="note">推断联动：赠礼成功后{selectedFaction.name}势力全体存活、非被俘人物忠诚 +5（非史实核验）。</span>}
                  {!preview.available && <span className="disabled-reason">{preview.label}：{preview.disabledReason}</span>}
                </Fragment>;
              })}
            </>}
            <p className="command-modal-status" role="status">{message}</p>
          </ActionDialog>}
          <section ref={mapStageRef} className="map-stage" aria-label="天下九州战略地图" onPointerDown={(event) => {
            if (event.button !== 0) return;
            if ((event.target as Element).closest('.map-zoom-controls, .map-alert, .map-legend')) return;
            dragRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, panX: mapPan.x, panY: mapPan.y, active: false };
          }} onPointerMove={(event) => {
            const drag = dragRef.current;
            if (!drag || drag.pointerId !== event.pointerId) return;
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            // 超过 4px 才算拖动，从城名上按下也能拖地图
            if (!drag.active) {
              if (Math.hypot(dx, dy) < 4) return;
              drag.active = true;
              setCityMenu(null);
              setHoveredCityId(null);
              if (typeof event.currentTarget.setPointerCapture === 'function') event.currentTarget.setPointerCapture(event.pointerId);
              event.currentTarget.classList.add('is-dragging');
              mapWorldRef.current?.classList.add('is-instant');
            }
            const world = mapWorldRef.current;
            if (world) world.style.transform = `translate(${drag.panX + dx}px, ${drag.panY + dy}px) scale(${mapZoom})`;
          }} onPointerUp={(event) => {
            const drag = dragRef.current;
            dragRef.current = null;
            if (!drag?.active) return;
            if (typeof event.currentTarget.hasPointerCapture === 'function' && event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
            event.currentTarget.classList.remove('is-dragging');
            suppressClickRef.current = true;
            window.setTimeout(() => { suppressClickRef.current = false; }, 0);
            setMapPan({ x: drag.panX + event.clientX - drag.x, y: drag.panY + event.clientY - drag.y });
          }} onPointerCancel={(event) => {
            const drag = dragRef.current;
            dragRef.current = null;
            event.currentTarget.classList.remove('is-dragging');
            if (drag?.active && mapWorldRef.current) mapWorldRef.current.style.transform = `translate(${drag.panX}px, ${drag.panY}px) scale(${mapZoom})`;
          }} onClickCapture={(event) => {
            if (!suppressClickRef.current) return;
            suppressClickRef.current = false;
            event.preventDefault();
            event.stopPropagation();
          }} onContextMenu={(event) => {
            if (cityMenu) { event.preventDefault(); stepBack(); return; }
            if (commandMode) { event.preventDefault(); stepBack(); return; }
            if (panelMode) { event.preventDefault(); setPanelMode(null); }
          }}>
            <div ref={mapWorldRef} className="map-world" style={{ transform: `translate(${mapPan.x}px, ${mapPan.y}px) scale(${mapZoom})`, '--march-duration': `${Math.round(620 / speed)}ms` } as React.CSSProperties}>
              <svg className="atlas-map" viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="天下九州战略地图">
                {knownCityIds.size === state.cities.length && <>
                  <path className="atlas-river" d="M9 29 C24 23 31 35 43 29 S63 25 77 30 S90 28 97 25" />
                  <path className="atlas-river atlas-river-small" d="M15 49 C27 45 34 52 42 57 S57 65 64 72 S79 78 91 84" />
                  <path className="atlas-river-glint" d="M9 29 C24 23 31 35 43 29 S63 25 77 30 S90 28 97 25" />
                  <path className="atlas-river-glint atlas-river-small-glint" d="M15 49 C27 45 34 52 42 57 S57 65 64 72 S79 78 91 84" />
                </>}
                {liubiao196Roads.map(([from, to]) => {
                  // 既有已知城市判断基础上兼容已探听道路（时效内且有天数）。
                  const roadKey = `${from.localeCompare(to) <= 0 ? from : to}|${from.localeCompare(to) <= 0 ? to : from}`;
                  if ((!knownCityIds.has(from) || !knownCityIds.has(to)) && !scoutedRoadKeys.has(roadKey)) return null;
                  const start = state.cities.find((city) => city.id === from)!;
                  const end = state.cities.find((city) => city.id === to)!;
                  return <g key={`${from}-${to}`}><line className="atlas-road-halo" x1={start.x} y1={start.y} x2={end.x} y2={end.y} /><line className="atlas-road" x1={start.x} y1={start.y} x2={end.x} y2={end.y} /></g>;
                })}
              </svg>
              {mapCityViews.map((city) => {
                const targetPreview = campaignTargetPreviews.find((preview) => preview.city.id === city.id);
                const transferTargetPreview = transferTargetPreviews.find((preview) => preview.city.id === city.id);
                const unavailableDuringDraft = Boolean(campaignDraft && !targetPreview || transferDraft && !transferTargetPreview
                  || commandMode && !campaignDraft && !transferDraft && (commandMode === 'diplomacy'
                    ? city.intelligence.status !== 'current'
                    : city.ownerFactionId !== player.id || city.intelligence.status !== 'current'));
                const ownerName = city.intelligence.status === 'current'
                  ? state.factions.find((faction) => faction.id === city.ownerFactionId)?.name ?? city.ownerFactionId
                  : city.intelligence.report?.ownerFactionName ?? '未知势力';
                const observationDate = city.intelligence.report?.observedDate;
                return <button
                key={city.id} type="button" disabled={unavailableDuringDraft} className={`liubiao-city ${city.id === (pendingTargetId ?? selectedCity.id) ? 'is-selected' : ''}${targetPreview || transferTargetPreview ? ' is-campaign-target' : ''}`}
                style={{ left: `${city.x}%`, top: `${city.y}%`, '--faction-color': factionColor[city.ownerFactionId] ?? '#70756f' } as React.CSSProperties}
                aria-label={city.name} aria-pressed={city.id === selectedCity.id} aria-description={transferDraft && transferTargetPreview
                  ? `${city.name} · 己方路线 ${transferTargetPreview.route.map((routeCityId) => state.cities.find((item) => item.id === routeCityId)?.name).join(' → ')} · ${transferTargetPreview.days}日 · 粮草 ${transferTargetPreview.minimumFood}`
                  : targetPreview
                  ? `${city.name} · ${targetPreview.days}日行军 · 粮草至少 ${targetPreview.minimumFood} · 我方战力 ${targetPreview.attack} / 敌方守军 ${targetPreview.defense} · ${targetPreview.expectedWin ? '按当前规则预计胜利' : '按当前规则预计失败'}`
                  : campaignDraft
                    ? `${city.name} · ${campaignTargetUnavailableReason(city)}`
                  : city.intelligence.status === 'current'
                    ? `${city.name} · ${ownerName}`
                    : `${city.name} · ${ownerName} · ${city.intelligence.status === 'unknown' ? '情报数值未知' : `观测于${observationDate?.year}年${observationDate?.month}月${observationDate?.day}日 · ${city.intelligence.status === 'expired' ? '情报已过期，局势可能变化' : '近期情报'}`}`}
                onPointerEnter={() => setHoveredCityId(city.id)}
                onPointerLeave={() => setHoveredCityId((current) => current === city.id ? null : current)}
                aria-haspopup={!commandMode && !campaignDraft && !transferDraft ? 'dialog' : undefined}
                aria-expanded={cityMenu?.cityId === city.id}
                onClick={(event) => selectMapCity(city.id, event.currentTarget)}><span className="city-marker" aria-hidden="true" />{city.name}</button>;
              })}
              {(() => {
                const cardCityId = cityMenu ? null : hoveredCityId ?? pendingTargetId;
                const city = mapCityViews.find((item) => item.id === cardCityId);
                if (!city) return null;
                const campaignPreview = campaignTargetPreviews.find((preview) => preview.city.id === city.id);
                const transferPreview = transferTargetPreviews.find((preview) => preview.city.id === city.id);
                const ownerName = city.intelligence.status === 'current'
                  ? state.factions.find((faction) => faction.id === city.ownerFactionId)?.name ?? city.ownerFactionId
                  : city.intelligence.report?.ownerFactionName ?? '未知势力';
                const observed = city.intelligence.report?.observedDate;
                const isPending = pendingTargetId === city.id;
                let hint: string | null = null;
                if (campaignDraft || transferDraft) {
                  hint = campaignPreview || transferPreview
                    ? isPending ? `再次点击确认${campaignDraft ? '出征' : '调兵'}` : '点击选定目标'
                    : campaignDraft ? campaignTargetUnavailableReason(city) : '非可达友军城或粮草不足';
                } else if (commandMode === 'diplomacy') {
                  hint = city.intelligence.status === 'current' ? '点击选择该势力' : '情报不足，无法选择';
                } else if (commandMode) {
                  hint = city.ownerFactionId === player.id && city.intelligence.status === 'current' ? `点击办理${commandMode === 'internal' ? '内政' : '军事'}` : '指令模式下只能选择己方城市';
                }
                return <div className="map-hover-card" aria-hidden="true" style={{ left: `${city.x}%`, top: `${city.y}%`, '--inverse-zoom': 1 / mapZoom } as React.CSSProperties}>
                  <strong><i style={{ backgroundColor: factionColor[city.ownerFactionId] ?? '#70756f' }} />{city.name}<span>{ownerName}</span></strong>
                  {campaignPreview ? <>
                    <span>行军 {campaignPreview.days} 日 · 粮草至少 {campaignPreview.minimumFood.toLocaleString()}</span>
                    <span className={campaignPreview.expectedWin ? 'is-good' : 'is-bad'}>我方战力 {campaignPreview.attack.toLocaleString()} / 敌方守军 {campaignPreview.defense.toLocaleString()} · {campaignPreview.expectedWin ? '预计胜利' : '预计失败'}</span>
                    {campaignPreview.factors.map((factor, factorIndex) => <span key={`${factor.label}-${factorIndex}`}>{factor.label}：{factor.detail}</span>)}
                  </> : transferPreview ? <>
                    <span>{transferPreview.route.map((routeCityId) => state.cities.find((item) => item.id === routeCityId)?.name).join(' → ')}</span>
                    <span>{transferPreview.days} 日 · 粮草 {transferPreview.minimumFood.toLocaleString()}</span>
                  </> : city.intelligence.status === 'current' ? <span>守军 {(city.fixedGarrison + city.movableGarrison).toLocaleString()} · 城防 {city.fort} · 人口 {city.population.toLocaleString()}</span>
                    : <span className="is-muted">{city.intelligence.status === 'unknown' ? '情报数值未知' : `观测于${observed?.year}年${observed?.month}月${observed?.day}日 · ${city.intelligence.status === 'expired' ? '情报已过期' : '近期情报'}`}</span>}
                  {hint && <small className={isPending ? 'is-confirm' : ''}>{hint}</small>}
                </div>;
              })()}
              {floaters.map((floater) => {
                const city = state.cities.find((item) => item.id === floater.cityId);
                return city ? <span key={floater.id} className="map-floater" aria-hidden="true" style={{ left: `${city.x}%`, top: `${city.y}%`, '--inverse-zoom': 1 / mapZoom } as React.CSSProperties}>{floater.text}</span> : null;
              })}
              {campaignMarkers.map((army) => <div
                className="campaign-army-marker"
                key={army.id}
                data-testid="campaign-army-marker"
                role="img"
                aria-label={`${army.owner.name}军，${army.commander.name}领军，${army.origin.name}至${army.target.name}，剩余${army.remainingDays}日`}
                style={{ left: `${army.x}%`, top: `${army.y}%`, '--faction-color': factionColor[army.owner.id] } as React.CSSProperties}
              ><span className="campaign-army-banner" aria-hidden="true">军</span><span className="campaign-army-label">{army.commander.name} · {army.troops.toLocaleString()}</span></div>)}
              {transferMarkers.map((transfer) => <div
                className="campaign-army-marker is-transfer"
                key={transfer.id}
                data-testid="transfer-army-marker"
                role="img"
                aria-label={`${state.factions.find((faction) => faction.id === transfer.factionId)?.name ?? transfer.factionId}军调动，${transfer.route[0]!.name}至${transfer.route.at(-1)!.name}，剩余${transfer.remainingDays}日`}
                style={{ left: `${transfer.x}%`, top: `${transfer.y}%`, '--faction-color': factionColor[transfer.factionId] } as React.CSSProperties}
              ><span className="campaign-army-banner" aria-hidden="true">调</span><span className="campaign-army-label">调动 · {liubiao196TroopsTotal(transfer).toLocaleString()}</span></div>)}
              {personTransferMarkers.map((transfer) => <div
                className="campaign-army-marker is-person-transfer"
                key={transfer.id}
                data-testid="person-transfer-marker"
                role="img"
                aria-label={`${transfer.person.name}行进中，${transfer.route[0]!.name}至${transfer.route.at(-1)!.name}，剩余${transfer.remainingDays}日`}
                style={{ left: `${transfer.x}%`, top: `${transfer.y}%`, '--faction-color': factionColor[transfer.factionId] } as React.CSSProperties}
              ><span className="campaign-army-banner" aria-hidden="true">人</span><span className="campaign-army-label">{transfer.person.name}</span></div>)}
            </div>
            <div className="map-zoom-controls" role="group" aria-label="地图缩放">
              <button type="button" aria-label="缩小地图" disabled={mapZoom <= minMapZoom} onClick={() => changeMapZoom(-mapZoomStep)}>−</button>
              <span aria-live="polite">{Math.round(mapZoom * 100)}%</span>
              <button type="button" aria-label="放大地图" disabled={mapZoom >= maxMapZoom} onClick={() => changeMapZoom(mapZoomStep)}>+</button>
              <button type="button" aria-label="重置地图缩放" onClick={() => { setMapZoom(1); setMapPan({ x: 0, y: 0 }); }}>重置</button>
            </div>
            <div className="map-caption"><span>政治地图</span><span>建安元年 · 九州</span></div>
            <div className="map-legend" aria-label="势力图例">
              {territoryFactionIds.map((factionId) => <span key={factionId}><i style={{ backgroundColor: factionColor[factionId] }} />
                {state.factions.find((faction) => faction.id === factionId)?.name ?? factionId}</span>)}
            </div>
            <p className={`map-alert${campaignDraft || transferDraft ? ' is-targeting' : ''}`} role="status">{transferDraft ? <>
              <strong>{state.cities.find((city) => city.id === transferDraft.fromCityId)?.name}调动编组</strong>
              <span>兵力 {liubiao196TroopsTotal(transferDraft).toLocaleString()} · 目标城粮草按路线计算</span>
              <span>可选友军城：{transferTargetPreviews.length ? transferTargetPreviews.map((preview) => `${preview.city.name}（${preview.days}日，粮草 ${preview.minimumFood}）`).join('、') : '无可达且粮草充足的友军城'}</span>
              <button type="button" onClick={() => { closeCommands(); setMessage('已取消军队调动。'); }}>取消调动</button>
            </> : campaignDraft ? <>
              <strong>{state.cities.find((city) => city.id === campaignDraft.fromCityId)?.name}出征编组</strong>
              <span>兵力 {(campaignDraft.infantry + campaignDraft.cavalry + campaignDraft.navy).toLocaleString()} · 粮草 {campaignDraft.food.toLocaleString()}</span>
              <span>可选目标：{campaignTargetPreviews.length ? campaignTargetPreviews.map((preview) => `${preview.city.name}（${preview.days}日，最低粮草 ${preview.minimumFood}，战力 ${preview.attack}/${preview.defense}，${preview.expectedWin ? '预计胜利' : '预计失败'}）`).join('、') : '无相邻且粮草充足的敌城'}</span>
              <button type="button" onClick={() => { closeCommands(); setMessage('已取消出征编组。'); }}>取消出征</button>
            </> : message}</p>
          </section>

          {panelMode && !commandMode && <section key={`${panelMode}-${panelMode === 'city' ? selectedCity.id : selectedFaction.id}`} className={`city-province-panel object-panel ${panelMode === 'city' ? 'is-city-view' : 'is-country-view'}`} role="dialog" aria-modal="false" aria-label={panelMode === 'city' ? `${selectedCity.name}城市详情` : `${selectedFaction.name}势力详情`}>
            <header className="city-province-header">
              <div>
                {panelMode === 'city' ? <><div className="province-heading"><span>城市详情</span><span>{provinceNames[selectedCity.region]}</span></div><h2>{selectedCity.name}</h2>{selectedCityCurrent
                  ? <button className="province-owner province-owner-link" type="button" onClick={() => openFactionPanel(selectedCity.ownerFactionId)} title="查看所属势力"><i style={{ backgroundColor: factionColor[selectedCity.ownerFactionId] ?? '#70756f' }} />{selectedCityOwnerName}</button>
                  : <p className="province-owner"><i style={{ backgroundColor: factionColor[selectedCity.ownerFactionId] ?? '#70756f' }} />{selectedCityOwnerName}</p>}</> : <><div className="province-heading"><span>势力详情</span><span>汉末群雄</span></div><h2>{selectedFaction.name}</h2><p className="province-owner"><i style={{ backgroundColor: factionColor[selectedFaction.id] }} />{selectedFaction.doctrine === 'wangdao' ? '王道' : selectedFaction.doctrine === 'badao' ? '霸道' : selectedFaction.doctrine === 'wodao' ? '我道' : '地方势力'}</p></>}
              </div>
              <button className="city-province-close" type="button" aria-label={panelMode === 'city' ? '关闭城市详情' : '关闭势力详情'} onClick={() => setPanelMode(null)}>×</button>
              <nav className="object-mode-switcher" aria-label="详情面板模式">
                <button type="button" aria-pressed={panelMode === 'city'} className={panelMode === 'city' ? 'is-active' : ''} onClick={() => selectCity(selectedCity.id)}>城市</button>
                <button type="button" aria-pressed={panelMode === 'faction'} className={panelMode === 'faction' ? 'is-active' : ''} onClick={() => openFactionPanel()}>势力</button>
              </nav>
            </header>
            {panelMode === 'city' ? <div className="city-province-body">
              {selectedCityCurrent ? <>
              {selectedCityReport && <p className="city-province-note">情报来源：{selectedCityReport.source === 'own-city' ? '己方城市' : selectedCityReport.source === 'person-location' ? '人物所在城市' : selectedCityReport.source === 'scouted' ? '谍报探听' : '相邻城市'} · 观测于{selectedCityReport.observedDate.year}年{selectedCityReport.observedDate.month}月{selectedCityReport.observedDate.day}日</p>}
              <dl className="province-ledger">
                <div><dt>守军</dt><dd>{(selectedCity.fixedGarrison + selectedCity.movableGarrison).toLocaleString()}</dd></div>
                <div><dt>城防</dt><dd>{selectedCity.fort}</dd></div>
                {selectedCityCanonical && (() => {
                  const shortage = getLiubiao196CityGarrisonShortage(selectedCityCanonical);
                  const maxQ = Math.max(shortage.fixed.q, shortage.infantry.q, shortage.cavalry.q, shortage.navy.q);
                  return maxQ > 0 ? <div><dt>守军缺粮</dt><dd>q {maxQ.toFixed(2)} · 效能 {(getLiubiao196CityDefenseEfficiency(selectedCityCanonical) * 100).toFixed(1)}%</dd></div> : null;
                })()}
                <div><dt>人口</dt><dd>{selectedCity.population.toLocaleString()}</dd></div>
                <div><dt>土地（商业）</dt><dd>{selectedCity.land}</dd></div>
                {selectedCity.ownerFactionId === player.id && <div><dt>农业</dt><dd>{selectedCity.agriculture}</dd></div>}
                <div><dt>治安</dt><dd>{getLiubiao196CityPublicOrder(selectedCity, frontierTensionActive)}</dd></div>
                {selectedCity.ownerFactionId === player.id && selectedCityCanonical && <div>
                  <dt>出征疲劳度</dt><dd>{selectedCityCanonical.campaignFatigue} · {actionPersons.length > 0
                    ? <>出发士气 {getLiubiao196CampaignDepartureMorale(
                    selectedCityCanonical,
                    state.persons.find((person) => person.id === campaignDefaults.commanderId) ?? actionPersons[0]!
                  )}</> : '无合格主将，无法出征'}</dd>
                </div>}
                {selectedCity.ownerFactionId === player.id && <div><dt>民生修正</dt><dd>{trainingCity?.welfare ?? 0}</dd></div>}
                <div><dt>人口月增长</dt><dd>{getLiubiao196CityMonthlyPopulationGrowthRate(selectedCity, frontierTensionActive).toFixed(2)}%</dd></div>
              </dl>
              {selectedCity.ownerFactionId === player.id && <>
                <div className="city-province-yields"><span>预计税收 <strong>{selectedCityYields.gold}</strong> 金 / 月</span><span>粮草产出 <strong>{selectedCityYields.food}</strong> / 月</span></div>
                {trainingCity && <p className="city-province-note">民生行动冷却：安民剩余 {getLiubiao196PacifyCooldownRemaining(state, trainingCity)} 日（本项 {liubiao196CivicParams.pacifyCooldownDays} 日，固定消耗规则规定的钱粮）；征税剩余 {getLiubiao196LevyCooldownRemaining(state, trainingCity)} 日（收益按本城人口与土地等级计算）。</p>}
                <div className="city-development-focus" role="group" aria-label="城市发展方向">
                  <span>发展方向：{selectedCity.developmentFocus === null ? '无方向' : selectedCity.developmentFocus === 'commerce' ? '商业' : '农业'}</span>
                  <button type="button" aria-pressed={selectedCity.developmentFocus === 'commerce'} disabled={!selectedCityCanSetDevelopmentFocus}
                    onClick={() => dispatch({ type: 'set-development-focus', factionId: player.id, cityId: selectedCity.id, focus: 'commerce' })}>商业方向</button>
                  <button type="button" aria-pressed={selectedCity.developmentFocus === 'agriculture'} disabled={!selectedCityCanSetDevelopmentFocus}
                    onClick={() => dispatch({ type: 'set-development-focus', factionId: player.id, cityId: selectedCity.id, focus: 'agriculture' })}>农业方向</button>
                  <button type="button" aria-pressed={selectedCity.developmentFocus === null} disabled={!selectedCityCanSetDevelopmentFocus}
                    onClick={() => dispatch({ type: 'set-development-focus', factionId: player.id, cityId: selectedCity.id, focus: null })}>无方向</button>
                </div>
                {selectedCityHasIncumbentGovernor && <p className="city-province-note">已任命太守；所选方向在月初由合格太守自动发展，不会立即升级。</p>}
                <div className="city-development-shortcuts">
                  <button type="button" disabled={!canIssueCommands} onClick={() => {
                    setPanelMode(null); setCommandMode('military'); setMilitaryAction('campaign'); setActionModal('military');
                  }}>出征编组</button>
                  {!selectedCityHasIncumbentGovernor && <>
                    <button type="button" disabled={!canIssueCommands} onClick={() => { setInternalAction('develop-commerce'); setCommandMode('internal'); setActionModal('internal'); }}>发展商业</button>
                    <button type="button" disabled={!canIssueCommands} onClick={() => { setInternalAction('develop-agriculture'); setCommandMode('internal'); setActionModal('internal'); }}>发展农业</button>
                  </>}
                  <button type="button" disabled={!canIssueCommands} onClick={() => { setInternalAction('fortify-city'); setCommandMode('internal'); setActionModal('internal'); }}>修筑城防</button>
                  <button type="button" disabled={!canIssueCommands} onClick={() => { setInternalAction('pacify-city'); setCommandMode('internal'); setActionModal('internal'); }}>安民</button>
                  <button type="button" disabled={!canIssueCommands} onClick={() => { setInternalAction('levy-tax'); setCommandMode('internal'); setActionModal('internal'); }}>临时征税</button>
                </div>
                <details className="panel-group growth-facilities" data-testid="facility-panel" open>
                  <summary>设施与特产 <span>{selectedCityCanonical?.facilities.length ?? 0}/{liubiao196FacilitySlots}</span></summary>
                  <p className="city-province-note" role="status">设施槽：{selectedCityCanonical?.facilities.length ?? 0}/{liubiao196FacilitySlots}（施工中另计 {selectedCityCanonical?.facilityProjects.length ?? 0}）· 城市特产：{selectedCityCanonical?.specialty
                    ? `${selectedCityCanonical.specialty.kind === 'gold' ? '月金' : '月粮'} +${selectedCityCanonical.specialty.bonusPercent}%（推断归属，参与结算）`
                    : '无（推断归属）'}</p>
                  {selectedCityCanonical && selectedCityCanonical.facilities.length > 0 && <ul className="facility-list">{selectedCityCanonical.facilities.map((facility) => <li key={facility.id}>
                    <strong>{liubiao196FacilityCatalogName(facility.kind)}</strong><span>完工 {formatGrowthDate(facility.completedDate)} · {liubiao196FacilityCatalogEffect(facility.kind)}</span>
                  </li>)}</ul>}
                  {selectedCityCanonical && selectedCityCanonical.facilityProjects.length > 0 && <ul className="facility-list">{selectedCityCanonical.facilityProjects.map((project) => <li key={project.id}>
                    <strong>{liubiao196FacilityCatalogName(project.kind)}</strong><span>施工中 · 预计 {formatGrowthDate(project.completionDate)} 完工</span>
                  </li>)}</ul>}
                  <ul className="facility-build-list">{facilityPreviews.map((preview) => <li key={preview.kind}>
                    <form className="panel-form" onSubmit={(event) => {
                      event.preventDefault();
                      const officerId = String(new FormData(event.currentTarget).get('officer'));
                      if (dispatch({ type: 'build-facility', factionId: player.id, cityId: selectedCity.id, officerId, kind: preview.kind },
                        { text: `${selectedCity.name}开始建造${preview.name}，预计${preview.days}日后完成。`, cityId: selectedCity.id, floater: `${preview.name} 开工` })) setMessage(`${selectedCity.name}开始建造${preview.name}，预计${preview.days}日后完成。`);
                    }}>
                      <strong>{preview.name}</strong>
                      <span>{preview.effect} · 耗金 {preview.gold} · 耗粮 {preview.food} · 工期 {preview.days} 日</span>
                      <label>执行人物 <select name="officer" disabled={preview.officers.length === 0}>{preview.officers.length === 0 && <option value="">无合格执行者</option>}{preview.officers.map((officer) => <option key={officer.id} value={officer.id}>{officer.name}</option>)}</select></label>
                      {!preview.available && <p className="disabled-reason" role="status" id={`facility-${preview.kind}-reason`}>{preview.disabledReason}</p>}
                      <button className="province-action" type="submit" disabled={!canIssueCommands || !preview.available || preview.officers.length === 0}
                        aria-label={`在${selectedCity.name}建造${preview.name}`} aria-description={preview.disabledReason ?? undefined}
                        aria-describedby={preview.available ? undefined : `facility-${preview.kind}-reason`}>建造{preview.name}</button>
                    </form>
                  </li>)}</ul>
                </details>
              </>}
              <details className="panel-group" open><summary>驻守人物 <span>{selectedCityOfficers.length}</span></summary>
                {selectedCityOfficers.length ? <ul className="city-officer-list">{selectedCityOfficers.map((person) => <li key={person.id}>
                  <strong>{person.name}{person.office === 'administrator' ? ' · 太守' : ''}</strong>
                  <span>{getLiubiao196PersonAge(person, state.date)}岁 · {person.health === 'healthy' ? '健康' : person.health === 'ill' ? '患病' : '重病'} · 统 {getLiubiao196EffectiveAttribute(person, 'leadership')} · 政 {getLiubiao196EffectiveAttribute(person, 'politics')} · 忠 {person.loyalty}</span>
                  {person.captive !== null && person.captive.byFactionId === player.id && <form className="panel-form" onSubmit={(event) => {
                    event.preventDefault();
                    dispatch({ type: 'release-captive', factionId: player.id, personId: person.id }, { text: `已释放${person.name}。` });
                  }}>
                    <span>被俘 · 释放：按原势力城市可达情况返回原属势力或转为浪人。</span>
                    <button className="province-action" type="submit" disabled={!canIssueCommands}>释放</button>
                  </form>}
                  {/* UI-MIL-004 索赎最小入口：金额与禁用原因由模拟侧权威状态派生，UI 不复制公式、不绕过权限检查。 */}
                  {person.captive !== null && person.captive.byFactionId === player.id && (() => {
                    const preview = getLiubiao196RansomPreview(state, player.id, person.id);
                    return <form className="panel-form" onSubmit={(event) => {
                      event.preventDefault();
                      dispatch({ type: 'ransom-captive', factionId: player.id, personId: person.id }, {
                        text: `已对${person.name}索赎：${preview.payerFactionName ?? '原势力'}支付 ${preview.amount.toLocaleString()} 金。`
                      });
                    }}>
                      <span>被俘 · 索赎 {preview.amount} 金{preview.payerFactionName ? `（${preview.payerFactionName}支付）` : ''}</span>
                      <button className="province-action" type="submit" disabled={!canIssueCommands || !preview.sufficient}>索赎（{preview.amount} 金）</button>
                      {preview.disabledReason && <span className="city-province-note">{preview.disabledReason}</span>}
                    </form>;
                  })()}
                  {/* UI-MIL-004 登用最小入口：效果由模拟侧权威状态派生，UI 不复制公式、不绕过权限检查。 */}
                  {person.captive !== null && person.captive.byFactionId === player.id && (() => {
                    const preview = getLiubiao196DraftPreview(state, player.id, person.id);
                    return <form className="panel-form" onSubmit={(event) => {
                      event.preventDefault();
                      dispatch({ type: 'draft-captive', factionId: player.id, personId: person.id }, { text: `已登用${person.name}。` });
                    }}>
                      <span>被俘 · 登用：所属 {preview.originalFactionName ?? '未知'} → {preview.capturingFactionName ?? '未知'} · 忠诚 {preview.loyalty} · {preview.skipReason ?? `原君主好感 ${preview.currentFavor} → ${preview.resultFavor}（${preview.favorDelta}）`}</span>
                      <button className="province-action" type="submit" disabled={!canIssueCommands || !preview.available}>登用</button>
                      {preview.disabledReason && <span className="city-province-note">{preview.disabledReason}</span>}
                    </form>;
                  })()}
                  {/* UI-MIL-004 处斩最小入口：死亡/好感对象与继位提示由模拟侧权威状态派生，UI 不复制公式、不绕过权限检查。 */}
                  {person.captive !== null && person.captive.byFactionId === player.id && (() => {
                    const preview = getLiubiao196ExecutePreview(state, player.id, person.id);
                    return <form className="panel-form" onSubmit={(event) => {
                      event.preventDefault();
                      dispatch({ type: 'execute-captive', factionId: player.id, personId: person.id }, { text: `已处斩${person.name}。` });
                    }}>
                      <span>被俘 · 处斩：{preview.targetName ?? person.name}将死亡 · 原势力其余{preview.affectedCount}人对{preview.capturingFactionName ?? '俘获方'}君主好感各 {preview.favorDelta}
                        {preview.favorChanges.length > 0 ? `（${preview.favorChanges.map((change) => `${change.personName} ${change.currentFavor}→${change.resultFavor}`).join('、')}）` : ''}
                        {preview.successionHint ? ` · ${preview.successionHint}` : ''}</span>
                      <button className="province-action" type="submit" disabled={!canIssueCommands || !preview.available}>处斩</button>
                      {preview.disabledReason && <span className="city-province-note">{preview.disabledReason}</span>}
                    </form>;
                  })()}
                </li>)}</ul> : <p className="city-province-note">暂无驻守人物。</p>}
              </details>
              {playerCharacter && selectedCity.id === playerCharacter.cityId && <details className="panel-group" open>
                <summary>现任君主人物资料与家庭</summary>
                <p className="city-province-note">{playerCharacter.name} · {getLiubiao196PersonAge(playerCharacter, state.date)}岁 · {playerCharacter.health === 'healthy' ? '健康' : playerCharacter.health === 'ill' ? '患病' : '重病'}{playerCharacter.spouseId ? ` · 配偶 ${state.persons.find((person) => person.id === playerCharacter.spouseId)?.name ?? playerCharacter.spouseId}` : ' · 未婚'}</p>
                <p className="city-province-note" role="status">忠诚 {playerCharacter.loyalty}{playerCharacter.loyalty < liubiao196GrowthParams.loyaltyWarning ? ' · 忠诚预警' : ''} · 经验 {playerCharacter.experience}/{liubiao196GrowthParams.experienceThreshold} · 个性 {playerCharacter.traitSource === 'verified' && playerCharacter.personality ? playerCharacter.personality + '（推断归属）' : '无'} · 特技 {playerCharacter.traitSource === 'verified' && playerCharacter.specialty && playerCharacter.specialty !== '无' ? playerCharacter.specialty + '（推断归属）' : '无'}</p>
                <p className="city-province-note">子女：{familyChildren.length}</p>
                {familyChildren.length > 0 && <ul className="faction-person-list">{familyChildren.map((child) => <li key={child.id}>
                  <strong>{child.name}</strong>
                  <span>{getLiubiao196PersonAge(child, state.date)}岁 · {child.sex === 'female' ? '女' : '男'} · {child.health === 'healthy' ? '健康' : child.health === 'ill' ? '患病' : '重病'} · {child.lineage === 'legitimate' ? '嫡出' : child.lineage === 'concubine' ? '庶出' : '无'}{child.adoptiveParentId === playerCharacter.id ? ' · 养子女' : ''}{child.educationFocus ? ` · ${educationFocuses.find((focus) => focus.id === child.educationFocus)?.label}` : ''}</span>
                  {playerCharacter.id === state.rulerPersonId && child.factionId === playerCharacter.factionId && child.status === 'alive'
                    && getLiubiao196PersonAge(child, state.date) >= 7 && getLiubiao196PersonAge(child, state.date) <= 15 && <form className="panel-form" key={child.educationFocus ?? 'unset'} onSubmit={(event) => {
                      event.preventDefault();
                      dispatch({ type: 'set-education-focus', targetPersonId: child.id,
                        focus: String(new FormData(event.currentTarget).get('educationFocus')) as NonNullable<typeof child.educationFocus> });
                    }}>
                    <label>教育重点 <select name="educationFocus" defaultValue={child.educationFocus ?? ''}>
                      <option value="" disabled>未设定</option>
                      {educationFocuses.map((focus) => <option key={focus.id} value={focus.id}>{focus.label}</option>)}
                    </select></label>
                    <button className="province-action" type="submit">设定重点</button>
                  </form>}
                </li>)}</ul>}
                {playerCharacter.status === 'alive' && playerCharacter.health !== 'severe' && getLiubiao196PersonAge(playerCharacter, state.date) >= 18
                  && playerCharacter.spouseId === null && playerCharacter.captive === null && (marriageCandidates.length > 0 ? <form className="panel-form" onSubmit={(event) => {
                    event.preventDefault();
                    const targetPersonId = String(new FormData(event.currentTarget).get('marriageTarget'));
                    dispatch({ type: 'marry-person', targetPersonId });
                  }}>
                    <label>正式婚配对象 <select name="marriageTarget">{marriageCandidates.map((person) => <option key={person.id} value={person.id}>{person.name} · {getLiubiao196PersonAge(person, state.date)}岁</option>)}</select></label>
                    <button className="province-action" type="submit">确认婚配</button>
                  </form> : <p className="city-province-note">暂无符合条件的婚配对象。</p>)}
                <p className="city-province-note">妾室：{playerCharacter.concubineIds.map((id) => state.persons.find((person) => person.id === id)?.name ?? id).join('、') || '无'}</p>
                <details className="panel-group"><summary>已知记忆 <span>{recentPlayerMemories.length}</span></summary>
                  {recentPlayerMemories.length > 0 ? <ul className="faction-person-list">{recentPlayerMemories.map((memory) => {
                    const actors = [memory.actorPersonId, memory.targetPersonId].filter((id): id is string => id !== null)
                      .map((id) => state.persons.find((person) => person.id === id)?.name ?? id);
                    return <li key={memory.id}><strong>{memoryEventLabels[memory.eventType]}</strong>
                      <span>{memory.date.year}-{String(memory.date.month).padStart(2, '0')}-{String(memory.date.day).padStart(2, '0')} · {actors.join(' / ') || '公开事件'} · {memory.source === 'witnessed' ? '亲历' : memory.source === 'visible' ? '视野' : '公开'}</span>
                    </li>;
                  })}</ul> : <p className="city-province-note">暂无已知记忆。</p>}
                </details>
                {playerCharacter.status === 'alive' && playerCharacter.health !== 'severe' && getLiubiao196PersonAge(playerCharacter, state.date) >= 18
                  && playerCharacter.sex === 'male' && playerCharacter.spouseId !== null && playerCharacter.concubineIds.length < 3
                  && (playerCharacter.factionId === null
                    ? <p className="city-province-note">浪人不可纳妾。</p>
                    : concubineCandidates.length > 0 ? <form className="panel-form" onSubmit={(event) => {
                      event.preventDefault();
                      dispatch({ type: 'take-concubine', targetPersonId: String(new FormData(event.currentTarget).get('concubineTarget')) });
                    }}>
                      <label>纳妾对象 <select name="concubineTarget">{concubineCandidates.map((person) => <option key={person.id} value={person.id}>{person.name} · {getLiubiao196PersonAge(person, state.date)}岁</option>)}</select></label>
                      <button className="province-action" type="submit">纳为妾室</button>
                    </form> : <p className="city-province-note">暂无符合条件的纳妾对象。</p>)}
                {playerCharacter.id === state.rulerPersonId && playerCharacter.status === 'alive' && playerCharacter.health !== 'severe'
                  && !travelingPersonIds.has(playerCharacter.id) && (adoptableChildren.length > 0 ? <form className="panel-form" onSubmit={(event) => {
                    event.preventDefault();
                    dispatch({ type: 'adopt-child', targetPersonId: String(new FormData(event.currentTarget).get('adoptionTarget')) });
                  }}>
                    <label>收养对象 <select name="adoptionTarget">{adoptableChildren.map((person) => <option key={person.id} value={person.id}>{person.name} · {getLiubiao196PersonAge(person, state.date)}岁</option>)}</select></label>
                    <button className="province-action" type="submit">收为养子女</button>
                  </form> : <p className="city-province-note">暂无符合条件的收养对象。</p>)}
              </details>}
              {selectedCity.ownerFactionId === player.id && <>
                <button className="province-action" type="button" onClick={() => setActionModal('internal')}>内政</button>
                <button className="province-action" type="button" onClick={() => setActionModal('military')}>军事</button>
              </>}
              {canIssueCommands && <button className="province-action" type="button" onClick={() => { setSelectedFactionId(selectedCity.ownerFactionId); setActionModal('diplomacy'); }}>外交</button>}
                </> : <section className="intelligence-report" aria-label="城市情报">
                  <h3>{selectedCityReport ? selectedCity.intelligence.status === 'expired' ? '过期情报' : '近期情报'
                    : selectedCity.intelligence.everObserved ? '情报未知' : '尚未获得情报'}</h3>
                  {selectedCityReport ? <>
                    <p>来源：{selectedCityReport.source === 'own-city' ? '己方城市' : selectedCityReport.source === 'person-location' ? '人物所在城市' : selectedCityReport.source === 'scouted' ? '谍报探听' : '相邻城市'} · 观测于{selectedCityReport.observedDate.year}年{selectedCityReport.observedDate.month}月{selectedCityReport.observedDate.day}日</p>
                    {selectedCity.intelligence.status === 'expired' && <p role="status">报告已过期，城市局势可能已经变化。</p>}
                    <dl className="province-ledger">
                      <div><dt>观测归属</dt><dd>{selectedCityReport.ownerFactionName}</dd></div>
                      <div><dt>观测守军</dt><dd>{(selectedCityReport.fixedGarrison + selectedCityReport.movableGarrison).toLocaleString()}</dd></div>
                      <div><dt>观测城防</dt><dd>{selectedCityReport.fort}</dd></div>
                      <div><dt>观测人口</dt><dd>{selectedCityReport.population.toLocaleString()}</dd></div>
                      <div><dt>观测土地</dt><dd>{selectedCityReport.land}</dd></div>
                    </dl>
                  </> : <p role="status">{selectedCity.intelligence.everObserved
                    ? '最近一次报告已超过 90 日，城市数值未知。'
                    : '该城市尚未被观测，归属与城市数值未知。'}</p>}
                </section>}
            </div> : <div className="city-province-body faction-province-body">
              <div className="faction-panel-summary"><div><span>{selectedFaction.id === player.id ? '治下城池' : '已知城池'}</span><strong>{factionCities.length}</strong></div><div><span>军队</span><strong>{selectedFaction.id === player.id ? factionArmies.length : '未知'}</strong></div><div><span>人物</span><strong>{selectedFaction.id === player.id ? factionPersons.length : '未知'}</strong></div></div>
              {/* UI-INT-001 主动谍报：预览/按钮/已探听道路全部来自模拟侧 helper，不复制公式或数值。 */}
              <details className="panel-group" open><summary>谍报探听 <span>{scoutPreviews.filter((preview) => preview.available).length}</span></summary>
                <ul className="faction-scout-list">
                  {scoutPreviews.map((preview) => <li key={preview.factionId}>
                    <strong>{preview.factionName}</strong>
                    <span>{preview.available ? `将揭示 ${preview.cityIds.length} 座城市 · ${preview.roads.length} 条道路` : preview.disabledReason}</span>
                    <button
                      className="province-action"
                      type="button"
                      data-testid={`scout-faction-${preview.factionId}`}
                      aria-label={`谍报探听${preview.factionName}`}
                      title={preview.disabledReason ?? `探听${preview.factionName}`}
                      disabled={!preview.available}
                      onClick={() => dispatch(
                        { type: 'scout-faction', factionId: preview.factionId },
                        { text: `已对${preview.factionName}施行谍报探听。` }
                      )}
                    >谍报探听</button>
                  </li>)}
                </ul>
                {scoutedRoadViews.length > 0 && <>
                  <h4>已探听道路</h4>
                  <ul className="faction-scout-road-list">
                    {scoutedRoadViews.map((road) => <li key={`${road.fromCityId}-${road.toCityId}`}>
                      <span>{state.cities.find((city) => city.id === road.fromCityId)?.name ?? road.fromCityId} → {state.cities.find((city) => city.id === road.toCityId)?.name ?? road.toCityId}</span>
                      <span>{road.status === 'expired' ? '道路情报已过期' : `${road.days}日 · ${road.status === 'current' ? '近期' : '可能变化'}`}</span>
                    </li>)}
                  </ul>
                </>}
              </details>
              {selectedFaction.id === player.id && <button className="province-action muster-order-open" type="button" disabled={!canIssueCommands} onClick={() => setIsMusterModalOpen(true)}>
                颁布全境征兵令 <span>按城分配 · 动员上限 {liubiao196MaxMobilizedPopulationPercent}%</span>
              </button>}
              {selectedFaction.id === player.id
                ? <details className="panel-group" open><summary>势力概览</summary><dl className="province-ledger"><div><dt>黄金</dt><dd>{selectedFaction.resources.gold.toLocaleString()}</dd></div><div><dt>粮草</dt><dd>{selectedFaction.resources.food.toLocaleString()}</dd></div><div><dt>官制品级</dt><dd>{state.court.rank}</dd></div><div><dt>声望</dt><dd>{playerMeasure.reputation}</dd></div><div><dt>稳定度</dt><dd>{playerMeasure.stability}</dd></div><div><dt>军事研发</dt><dd>{playerMeasure.completedResearch.military} 级</dd></div><div><dt>内政研发</dt><dd>{playerMeasure.completedResearch.domestic} 级</dd></div></dl></details>
                : <p className="city-province-note">该势力的资源与人物详情尚无情报。</p>}
              {selectedFaction.id === player.id && <details className="panel-group growth-research" data-testid="research-panel" open>
                <summary>科技研发 <span>2 条 · 3 级</span></summary>
                <p className="city-province-note" role="status">固定目录：军事、内政两条线，各三级；无分支或前置科技树。只能研发当前线下一级。</p>
                <ul className="research-catalog">{liubiao196ResearchCatalog.map((definition) => <li key={definition.line}>
                  <strong>{definition.name}</strong>
                  <span>{definition.levels.map((spec) => `${spec.level}级：${spec.cost} 金 / ${spec.days} 日 / ${spec.effect}`).join('；')}</span>
                </li>)}</ul>
                {playerMeasure.research && <p className="city-province-note" role="status">
                  研发中：{liubiao196ResearchCatalog.find((definition) => definition.line === playerMeasure.research!.line)?.name ?? playerMeasure.research.line}{playerMeasure.research.level}级 · 预计 {formatGrowthDate(playerMeasure.research.completionDate)} 完成。
                </p>}
                <ul className="research-actions">{researchPreviews.map((preview) => <li key={preview.line}>
                  <span>{preview.name}当前 {preview.currentLevel} 级{preview.nextLevel === null ? '（已满级）' : ` · 下一级 ${preview.nextLevel} 级：${preview.spec!.cost} 金 / ${preview.spec!.days} 日 / ${preview.spec!.effect}`}</span>
                  {preview.nextLevel !== null && <>
                    {!preview.available && <p className="disabled-reason" role="status" id={`research-${preview.line}-reason`}>{preview.disabledReason}</p>}
                    <button className="province-action" type="button" disabled={!canIssueCommands || !preview.available}
                      aria-label={`研发${preview.name}${preview.nextLevel}级`} aria-description={preview.disabledReason ?? undefined}
                      aria-describedby={preview.available ? undefined : `research-${preview.line}-reason`}
                      onClick={() => dispatch({ type: 'start-research', factionId: player.id, line: preview.line },
                        { text: `开始研发${preview.name}${preview.nextLevel}级，预计${preview.spec!.days}日后完成。` })}>研发{preview.name}{preview.nextLevel}级</button>
                  </>}
                </li>)}</ul>
              </details>}
              {selectedFaction.id === player.id && <details className="panel-group" open>
                <summary>立嗣与继承管理</summary>
                <p className="city-province-note">当前指定继承人：{state.designatedHeirPersonId
                  ? state.persons.find((person) => person.id === state.designatedHeirPersonId)?.name ?? '未知'
                  : '未指定'}</p>
                {factionHeirCandidates.length > 0
                  ? <form className="panel-form" onSubmit={(event) => {
                    event.preventDefault();
                    const personId = String(new FormData(event.currentTarget).get('heir'));
                    const candidate = factionHeirCandidates.find((person) => person.id === personId);
                    if (candidate) dispatch({ type: 'designate-heir', personId: candidate.id }, { text: `已指定${candidate.name}为继承人。` });
                  }}>
                    <label>继承人 <select name="heir" disabled={!canIssueCommands} defaultValue={state.designatedHeirPersonId ?? factionHeirCandidates[0]!.id}>
                      {factionHeirCandidates.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
                    </select></label>
                    <button className="province-action" type="submit" disabled={!canIssueCommands}>确认立嗣</button>
                  </form>
                  : <p className="city-province-note">暂无符合资格的成年存活本方人物。</p>}
              </details>}
              {selectedFaction.id === player.id && <details className="panel-group" open><summary>人物、官职与家庭 <span>{factionPersons.length}</span></summary><ul className="faction-person-list">{factionPersons.map((person) => {
                const family = state.persons.filter((relative) => relative.id === person.spouseId
                  || relative.fatherId === person.id || relative.motherId === person.id || relative.adoptiveParentId === person.id
                  || person.fatherId === relative.id || person.motherId === relative.id || person.adoptiveParentId === relative.id);
                return <li key={person.id}><strong>{person.name}</strong><span>{state.cities.find((city) => city.id === person.cityId)?.name ?? '在野'} · {person.id === selectedFaction.rulerPersonId ? '君主' : officeLabels[person.office]} · {getLiubiao196PersonAge(person, state.date)}岁 · {person.health === 'healthy' ? '健康' : person.health === 'ill' ? '患病' : '重病'}{person.spouseId ? ` · 配偶 ${state.persons.find((relative) => relative.id === person.spouseId)?.name ?? person.spouseId}` : ''}</span>
                  <span role="status">忠诚 {person.loyalty}{person.loyalty < liubiao196GrowthParams.loyaltyWarning ? ' · 忠诚预警' : ''} · 经验 {person.experience}/{liubiao196GrowthParams.experienceThreshold}</span>
                  <span>个性 {person.traitSource === 'verified' && person.personality ? person.personality + '（推断归属）' : '无'} · 特技 {person.traitSource === 'verified' && person.specialty && person.specialty !== '无' ? person.specialty + '（推断归属）' : '无'}</span>
                  <details className="panel-group"><summary>家庭 <span>{family.length}</span></summary>{family.length > 0
                    ? <ul className="faction-person-list">{family.map((relative) =>
                      <li key={relative.id}><strong>{relative.name}</strong><span>{relative.factionId === selectedFaction.id ? '本势力人物' : '势力外人物'} · {relative.status === 'alive' ? '在世' : '已故'} · {relative.lineage === 'legitimate' ? '嫡出' : relative.lineage === 'concubine' ? '庶出' : '亲属'}</span></li>
                    )}</ul>
                    : <p className="city-province-note">暂无已登记家庭成员。</p>}</details>
                </li>;
              })}</ul></details>}
              {selectedFaction.id === player.id && <details className="panel-group" open>
                <summary>官职任免</summary>
                <ul className="faction-person-list">{courtOffices.map((office) => {
                  const official = factionPersons.find((person) => person.office === office.id);
                  return <li key={office.id}>
                    <strong>{office.label}</strong><span>{official?.name ?? '空缺'} · {official ? state.cities.find((city) => city.id === official.cityId)?.name : '待任命'}</span>
                    {official && <button className="province-action" type="button" disabled={!canIssueCommands} onClick={() => dispatch({
                      type: 'appoint', factionId: selectedFaction.id, personId: official.id, cityId: official.cityId, office: 'none'
                    })}>免职</button>}
                    {appointableFactionOfficers.length > 0 && <form className="panel-form" onSubmit={(event) => {
                      event.preventDefault();
                      const personId = String(new FormData(event.currentTarget).get('person'));
                      const candidate = appointableFactionOfficers.find((person) => person.id === personId);
                      if (candidate) dispatch({ type: 'appoint', factionId: selectedFaction.id, personId, cityId: candidate.cityId, office: office.id });
                    }}>
                      <label>任命人选 <select name="person" disabled={!canIssueCommands}>{appointableFactionOfficers.map((person) => <option key={person.id} value={person.id}>{person.name} · {state.cities.find((city) => city.id === person.cityId)?.name}</option>)}</select></label>
                      <button className="province-action" type="submit" disabled={!canIssueCommands}>任命{office.label}</button>
                    </form>}
                  </li>;
                })}</ul>
              </details>}
              {selectedFaction.id === player.id && <details className="panel-group" open>
                <summary>顾问建议 <span>{adviserRecommendations.length}</span></summary>
                {adviserRecommendations.length > 0 ? <ul className="faction-person-list">{adviserRecommendations.map((recommendation) => {
                  const adviser = factionPersons.find((person) => person.id === recommendation.adviserPersonId)!;
                  const date = recommendation.observedDate;
                  return <li key={recommendation.adviserPersonId}>
                    <strong>{adviser.name} · {officeLabels[recommendation.office]}</strong>
                    <span>建议行动：{recommendation.actionId ?? '无可执行建议'} · 风险等级：{recommendation.risk === 'low' ? '低' : recommendation.risk === 'medium' ? '中' : '高'} · 观测日期：{date.year}-{String(date.month).padStart(2, '0')}-{String(date.day).padStart(2, '0')}</span>
                    <span>依据：{recommendation.rationale}</span>
                    {recommendation.command && <code>{JSON.stringify(recommendation.command)}</code>}
                  </li>;
                })}</ul> : <p className="city-province-note">暂无可用顾问。</p>}
              </details>}
              <button className="province-action" type="button" disabled={!canIssueCommands} onClick={() => setActionModal('diplomacy')}>外交</button>
            </div>}
          </section>
          }
          <aside className="outliner-panel" aria-label="局势概览">
            <h2>局势概览</h2>
            <details className="outliner-group" open>
              <summary>战事与行军 <span>{state.campaigns.length + state.sieges.length + state.transfers.length + state.personTransfers.length}</span></summary>
              {state.campaigns.map((campaign) => {
                const availability = recallAvailability(campaign);
                const commanderName = state.persons.find((person) => person.id === campaign.commanderId)?.name ?? '';
                return <div className="outliner-entry" key={campaign.id}>
                  <span>{campaign.fromCityId} → {campaign.targetCityId} · {campaign.remainingDays}日</span>
                  <button
                    type="button"
                    data-testid="campaign-recall-button"
                    aria-label={`召回出征${campaign.id}`}
                    title={availability.enabled ? '召回在途出征' : availability.reason}
                    disabled={!availability.enabled}
                    onClick={() => dispatch(
                      { type: 'recall-campaign', factionId: campaign.factionId, campaignId: campaign.id },
                      { text: `已召回${commanderName}部，部队返回出发城。`, cityId: campaign.fromCityId, floater: '召回' }
                    )}
                  >召回</button>
                  {!availability.enabled && <small className="is-muted">{availability.reason}</small>}
                </div>;
              })}
              {state.sieges.map((siege) => {
                const isPlayer = siege.factionId === player.id;
                const hasPendingChoice = state.pendingSiegeDecisions.some((decision) => decision.siegeId === siege.id);
                const commanderName = state.persons.find((person) => person.id === siege.commanderId)?.name ?? '';
                return <div className="outliner-entry" key={siege.id} data-testid="siege-entry">
                  <span>围城 {state.cities.find((city) => city.id === siege.targetCityId)?.name ?? siege.targetCityId} · 第{siege.day}日 · {siege.infantry + siege.cavalry + siege.navy}人 · 士气 {siege.morale} · {siege.supplyStatus === 'starving' ? '断粮' : siege.supplyStatus === 'resupplied' ? '补给中' : '携粮'}</span>
                  {isPlayer && hasPendingChoice && <button type="button" data-testid="siege-withdraw-button" aria-label={`撤回围城${siege.id}`}
                    onClick={() => dispatch({ type: 'withdraw-siege', factionId: siege.factionId, siegeId: siege.id },
                      { text: `${commanderName}部已撤围返回出发城。`, cityId: siege.fromCityId, floater: '撤围' })}>撤军</button>}
                </div>;
              })}
              {state.transfers.map((transfer) => <p className="outliner-entry" key={transfer.id}>{transfer.route.map((cityId) => state.cities.find((city) => city.id === cityId)?.name ?? cityId).join(' → ')} · 调动 · {transfer.remainingDays}日</p>)}
              {state.personTransfers.map((transfer) => <p className="outliner-entry" key={transfer.id}>{state.persons.find((person) => person.id === transfer.personId)?.name} · {transfer.route.map((cityId) => state.cities.find((city) => city.id === cityId)?.name ?? cityId).join(' → ')} · {transfer.remainingDays}日</p>)}
              {state.campaigns.length + state.sieges.length + state.transfers.length + state.personTransfers.length === 0 && <p className="outliner-empty">暂无进行中的战事</p>}
            </details>
            <details className="outliner-group">
              <summary>外交文书 <span>{state.proposals.filter((proposal) => proposal.status === 'pending').length}</span></summary>
              {state.proposals.length ? state.proposals.map((proposal) => {
                const incoming = proposal.toFactionId === player.id;
                const otherFactionId = incoming ? proposal.fromFactionId : proposal.toFactionId;
                const otherName = state.factions.find((faction) => faction.id === otherFactionId)?.name ?? otherFactionId;
                const actionName = liubiao196DiplomacyActionLabel(proposal.action);
                const statusName = proposal.status === 'pending' ? `${incoming ? '待我方回应' : '待对方回应'} ${proposal.daysRemaining}日`
                  : proposal.status === 'withdrawn' ? '已撤回'
                    : proposal.status === 'expired' ? '已过期'
                      : proposal.status === 'accepted' ? '已接受' : '已拒绝';
                return <div className="outliner-entry" key={proposal.id}>
                  <span>{incoming ? '来自' : '致'}{otherName} · {actionName} · {statusName}</span>
                  {proposal.status === 'pending' && !incoming && <button type="button" aria-label={`撤回对${otherName}的${actionName}提议`} onClick={() => dispatch({ type: 'withdraw-diplomacy', proposalId: proposal.id })}>撤回</button>}
                </div>;
              }) : <p className="outliner-empty">暂无待回应文书</p>}
              {state.treaties.length > 0 && <div className="outliner-entry is-muted">永久条约</div>}
              {state.treaties.map((treaty) => {
                const first = state.factions.find((faction) => faction.id === treaty.fromFactionId)?.name ?? treaty.fromFactionId;
                const second = state.factions.find((faction) => faction.id === treaty.toFactionId)?.name ?? treaty.toFactionId;
                return <div className="outliner-entry" key={treaty.id}>
                  <span>永久条约 · {first}与{second} · {liubiao196DiplomacyActionLabel(treaty.kind)}</span>
                </div>;
              })}
              {state.truces.length > 0 && <div className="outliner-entry is-muted">停战</div>}
              {state.truces.map((truce) => {
                const first = state.factions.find((faction) => faction.id === truce.factionAId)?.name ?? truce.factionAId;
                const second = state.factions.find((faction) => faction.id === truce.factionBId)?.name ?? truce.factionBId;
                return <div className="outliner-entry" key={`truce-${truce.factionAId}-${truce.factionBId}`}>
                  <span>停战 · {first}与{second} · 剩余 {truce.remainingDays}日 · 失效 {truce.expiresDate.year}-{truce.expiresDate.month}-{truce.expiresDate.day}</span>
                </div>;
              })}
              {state.diplomacyCooldowns.length > 0 && <div className="outliner-entry is-muted">外交冷却</div>}
              {state.diplomacyCooldowns.map((cooldown) => {
                const first = state.factions.find((faction) => faction.id === cooldown.factionAId)?.name ?? cooldown.factionAId;
                const second = state.factions.find((faction) => faction.id === cooldown.factionBId)?.name ?? cooldown.factionBId;
                const remaining = getLiubiao196DiplomacyCooldownRemaining(state, cooldown.factionAId, cooldown.factionBId, cooldown.action);
                return <div className="outliner-entry" key={`cooldown-${cooldown.factionAId}-${cooldown.factionBId}-${cooldown.action}`}>
                  <span>{liubiao196DiplomacyActionLabel(cooldown.action as Liubiao196DiplomacyAction)}冷却 · {first}与{second} · 剩余 {remaining}日</span>
                </div>;
              })}
            </details>
            <details className="outliner-group" open>
              <summary>战事、和约与附庸 <span>{playerWars.length + state.peaceProposals.filter((proposal) => proposal.status === 'pending').length}</span></summary>
              {state.wars.map((war) => {
                const attacker = state.factions.find((faction) => faction.id === war.attackerFactionId)?.name ?? war.attackerFactionId;
                const defender = state.factions.find((faction) => faction.id === war.defenderFactionId)?.name ?? war.defenderFactionId;
                return <div className="outliner-entry" key={war.id}>
                  <span>战事记录 · {attacker} → {defender} · 理由 {warReasonLabels[war.reason]} · 开战 {war.startDate.year}-{war.startDate.month}-{war.startDate.day} · {war.status === 'active' ? '进行中' : '已结束'}</span>
                </div>;
              })}
              {state.peaceProposals.map((proposal) => {
                const from = state.factions.find((faction) => faction.id === proposal.fromFactionId)?.name ?? proposal.fromFactionId;
                const to = state.factions.find((faction) => faction.id === proposal.toFactionId)?.name ?? proposal.toFactionId;
                const status = proposal.status === 'pending' ? '待回应' : proposal.status === 'accepted' ? '已接受'
                  : proposal.status === 'rejected' ? '已拒绝' : '已过期';
                return <div className="outliner-entry" key={proposal.id}>
                  <span>和约 · {from} → {to} · {describePeaceTerm(state, proposal.term)} · {status}</span>
                  {proposal.status === 'pending' && proposal.toFactionId === player.id && <>
                    <button type="button" aria-label={`接受来自${from}的和约`} onClick={() => dispatch({ type: 'respond-peace', proposalId: proposal.id, response: 'accept' })}>接受</button>
                    <button type="button" aria-label={`拒绝来自${from}的和约`} onClick={() => dispatch({ type: 'respond-peace', proposalId: proposal.id, response: 'reject' })}>拒绝</button>
                  </>}
                </div>;
              })}
              {state.vassalRelations.map((relation) => {
                const suzerain = state.factions.find((faction) => faction.id === relation.suzerainFactionId)?.name ?? relation.suzerainFactionId;
                const vassal = state.factions.find((faction) => faction.id === relation.vassalFactionId)?.name ?? relation.vassalFactionId;
                return <div className="outliner-entry" key={`${relation.suzerainFactionId}-${relation.vassalFactionId}`}>
                  <span>附庸 · {vassal} 臣属于 {suzerain} · 无朝贡</span>
                  {relation.suzerainFactionId === player.id && <button type="button" aria-label={`解除${vassal}的附庸关系`}
                    onClick={() => dispatch({ type: 'release-vassal', suzerainFactionId: player.id, vassalFactionId: relation.vassalFactionId })}>解除附庸</button>}
                </div>;
              })}
              {state.independenceRequests.map((request) => {
                const vassal = state.factions.find((faction) => faction.id === request.vassalFactionId)?.name ?? request.vassalFactionId;
                const suzerain = state.factions.find((faction) => faction.id === request.suzerainFactionId)?.name ?? request.suzerainFactionId;
                return <div className="outliner-entry" key={request.id}>
                  <span>独立请求 · {vassal} → {suzerain} · {request.status === 'pending' ? `待回应 ${request.daysRemaining}日` : request.status === 'accepted' ? '已接受' : request.status === 'rejected' ? '已拒绝' : '已过期'}</span>
                  {request.status === 'pending' && request.suzerainFactionId === player.id && <>
                    <button type="button" aria-label={`接受${vassal}独立`} onClick={() => dispatch({ type: 'respond-independence', requestId: request.id, response: 'accept' })}>接受独立</button>
                    <button type="button" aria-label={`拒绝${vassal}独立`} onClick={() => dispatch({ type: 'respond-independence', requestId: request.id, response: 'reject' })}>拒绝独立</button>
                  </>}
                </div>;
              })}
              {state.wars.length + state.peaceProposals.length + state.vassalRelations.length + state.independenceRequests.length === 0
                && <p className="outliner-empty">暂无战事、和约或附庸关系</p>}
            </details>
            <details className="outliner-group" data-testid="loyalty-warning-panel" open>
              <summary>忠诚预警 <span>{lowLoyaltyPersons.length}</span></summary>
              {lowLoyaltyPersons.length ? lowLoyaltyPersons.map((person) => <div className="outliner-entry" key={person.id}>
                <span role="status">{person.name} · 忠诚 {person.loyalty}（低于 {liubiao196GrowthParams.loyaltyWarning}）· 月初低于 {liubiao196GrowthParams.defectionThreshold} 将按目标规则离开或在野</span>
              </div>) : <p className="outliner-empty">暂无忠诚预警</p>}
            </details>
            <details className="outliner-group" open>
              <summary>天下动态 <span>{worldNotifications.length}</span></summary>
              {worldNotifications.length ? worldNotifications.map((notification) => <div className="outliner-entry" key={notification.id}>
                <span>{notification.title}</span>
              </div>) : <p className="outliner-empty">暂无其他势力动态</p>}
            </details>
          </aside>
        </div>

        {cityMenu && (() => {
          const city = mapCityViews.find((item) => item.id === cityMenu.cityId)!;
          const cityHasIncumbentGovernor = city.ownerFactionId === player.id
            && getLiubiao196IncumbentGovernor(state, city.id) !== null;
          const categories = [
            { id: 'internal', label: '内政', description: '任命 · 势力内人物调动' },
            { id: 'military', label: '军事', description: '征兵 · 出征 · 调兵 · 训练守军' },
            { id: 'diplomacy', label: '外交', description: liubiao196DiplomacyActions.map((action) => liubiao196DiplomacyActionLabel(action)).join(' · ') }
          ] as const;
          const actions = cityMenu.category === 'internal'
            ? [{ id: 'appoint', label: '任命太守', hint: '选择本城任职人物' }, { id: 'move-person', label: '势力内人物调动', hint: '从己方城市名册选择人物及目的城' },
              ...(!cityHasIncumbentGovernor ? [{ id: 'develop-commerce', label: '发展商业', hint: '提升商业等级与月金预览' }, { id: 'develop-agriculture', label: '发展农业', hint: '提升农业等级与月粮预览' }] : []),
              { id: 'fortify-city', label: '修筑城防', hint: '提升本城城防，耗费钱粮' },
              ...(city.ownerFactionId === player.id ? [{ id: 'pacify-city', label: '安民', hint: '同时消耗规则规定的钱粮，改善本城民生与治安' }, { id: 'levy-tax', label: '临时征税', hint: '增加共同库存金钱并降低本城民生与治安' }] : [])]
            : cityMenu.category === 'military'
              ? [{ id: 'recruit', label: '征兵', hint: '滑条分配兵额，预览钱粮消耗' }, { id: 'campaign', label: '出征', hint: '从本城编组，再在地图选敌城' }, { id: 'transfer', label: '调兵', hint: '从本城调出，选择友军目的城' }, { id: 'train-troops', label: '训练守军', hint: '查看训练度、成本与冷却并训练本城守军' }]
              : liubiao196DiplomacyActions.map((action) => {
                const label = liubiao196DiplomacyActionLabel(action);
                if (city.ownerFactionId === player.id) return { id: action, label, hint: `提出${label}，下一步选择外交对象` };
                const preview = getLiubiao196ProposalPreview(state, city.ownerFactionId, action);
                return { id: action, label, hint: preview.available ? `提出${label}，等待对方回应` : `${label}不可用：${preview.disabledReason}` };
              });
          const cityDevOfficers = city.ownerFactionId === player.id && city.intelligence.status === 'current' ? getLiubiao196DevelopmentOfficers(state, player.id, city.id) : [];
          const governorDevelopmentAccess = playerCharacter !== null && cityDevOfficers.some((officer) => officer.id === playerCharacter.id);
          const lockReason = cityMenu.category === 'internal' && governorDevelopmentAccess ? null : commandLockReason ?? (city.intelligence.status !== 'current' ? '情报不足，无法在此城发布指令。'
            : cityMenu.category !== 'diplomacy' && city.ownerFactionId !== player.id ? '非己方城市，不能办理内政或从此城调兵出征。' : null);
          return createPortal(<div ref={cityMenuRef} className={`city-command-menu${cityMenu.category ? ' is-expanded' : ''}`} role="dialog" aria-modal="false" aria-label={`${city.name}城市菜单`}
            style={{ left: Math.max(8, Math.min(cityMenu.x, window.innerWidth - (cityMenu.category ? 352 : 188))), top: Math.max(8, Math.min(cityMenu.y, window.innerHeight - 310)) }}
            onContextMenu={(event) => { event.preventDefault(); stepBack(); }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft' && cityMenu.category) {
                event.preventDefault();
                setCityMenu({ ...cityMenu, category: null });
                cityMenuRef.current?.querySelector<HTMLButtonElement>(`[data-category="${cityMenu.category}"]`)?.focus();
              }
              if (event.key === 'ArrowRight' && cityMenu.category) {
                event.preventDefault();
                cityMenuRef.current?.querySelector<HTMLButtonElement>('.city-command-submenu button:not(:disabled)')?.focus();
              }
              if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
              event.preventDefault();
              const parent = (event.target as HTMLElement).closest('.city-command-categories, .city-command-submenu') ?? cityMenuRef.current;
              const buttons = Array.from(parent?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);
              const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
              buttons[(index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus();
            }}>
            <header><strong>{city.name}</strong><span>城市指令</span><button type="button" aria-label="关闭城市菜单" onClick={() => { setCityMenu(null); cityMenuTriggerRef.current?.focus(); }}>×</button></header>
            <div className="city-command-columns">
              <div className="city-command-categories">
                {categories.map((category) => <button key={category.id} type="button" data-category={category.id} aria-label={category.label} aria-description={category.description} aria-expanded={cityMenu.category === category.id}
                  onMouseEnter={() => { if (cityMenu.category) setCityMenu({ ...cityMenu, category: category.id }); }}
                  onClick={() => setCityMenu({ ...cityMenu, category: category.id })}>
                  <strong>{category.label}<span aria-hidden="true">›</span></strong>
                </button>)}
                <button type="button" onClick={() => { setCityMenu(null); selectCity(city.id); }}>城市详情</button>
              </div>
              {cityMenu.category && <div className="city-command-submenu" aria-label="二级指令">
                  <button className="city-command-back" type="button" onClick={() => setCityMenu({ ...cityMenu, category: null })}>‹ 返回分类</button>
                  {lockReason && <p className="disabled-reason" role="status">{lockReason}</p>}
                  {!lockReason && cityMenu.category === 'diplomacy' && <p>外交对象：{city.ownerFactionId === player.id ? '下一步选择其他势力' : state.factions.find((faction) => faction.id === city.ownerFactionId)?.name}</p>}
                  {actions.map((action) => <button key={action.id} type="button" aria-label={action.label} aria-description={action.hint} disabled={lockReason !== null || cityMenu.category === 'internal' && !canIssueCommands && !action.id.startsWith('develop-') && !['fortify-city', 'pacify-city', 'levy-tax'].includes(action.id) || cityMenu.category === 'diplomacy' && city.ownerFactionId !== player.id && !getLiubiao196ProposalPreview(state, city.ownerFactionId, action.id as Liubiao196DiplomacyAction).available} onClick={() => { if (cityMenu.category) { if (['develop-commerce', 'develop-agriculture', 'fortify-city', 'pacify-city', 'levy-tax'].includes(action.id)) setInternalAction(action.id as typeof internalAction); openCityAction(cityMenu.category, action.id); } }}>
                    <strong>{action.label}</strong><small>{action.hint}</small>
                  </button>)}
              </div>}
            </div>
          </div>, document.body);
        })()}

        <footer className="controlbar" aria-label="战报栏">
          <p className="log-ticker" aria-live="polite">{state.log[state.log.length - 1]}</p>
          <details className="log-drop">
            <summary>战报 <span>({state.log.length})</span></summary>
            <ul>{state.log.slice(-8).reverse().map((entry, index) => <li key={`${state.log.length - index}-${entry}`}>{entry}</li>)}</ul>
          </details>
        </footer>
        {isMusterModalOpen && <div className="command-modal-backdrop" onMouseDown={() => setIsMusterModalOpen(false)}>
          <section className="command-modal muster-order-modal" role="dialog" aria-modal="true" aria-labelledby="muster-modal-title" onMouseDown={(event) => event.stopPropagation()}>
            <header className="command-modal-header">
              <h2 id="muster-modal-title">全境征兵令</h2>
              <button className="modal-close" type="button" aria-label="关闭全境征兵令" onClick={() => setIsMusterModalOpen(false)}>×</button>
            </header>
            <form onSubmit={(event) => {
              event.preventDefault();
              if (!musterValid) return;
              if (dispatch({ type: 'recruit-muster', factionId: player.id, allocations: musterAllocations },
                { text: `全境征兵令已颁布：${musterAllocations.length} 城共征步军 ${musterPlannedInfantry.toLocaleString()}、马军 ${musterPlannedCavalry.toLocaleString()}。` })) {
                musterAllocations.forEach((allocation) => pushFloater(allocation.cityId, `+${(allocation.infantry + allocation.cavalry).toLocaleString()} 兵`));
                setMusterCityAmounts({});
                setIsMusterModalOpen(false);
              }
            }}>
              <div className="command-modal-body muster-modal-body">
                <strong>各城征兵分配</strong>
                <div className="muster-modal-fields">
                  <QuantityRange id="muster-cavalry-share" label="马军占比" unit="%" max={100} step={5} value={musterCavalrySharePercent} onChange={(value) => {
                    setMusterCityAmounts(musterCurrentAmounts);
                    setMusterCavalrySharePercent(value);
                  }} />
                </div>
                <p className="recruit-preview">每城累计动员上限 {liubiao196MaxMobilizedPopulationPercent}%。</p>
                <p className="recruit-preview">势力共用国库：黄金 {player.resources.gold.toLocaleString()} · 粮草 {player.resources.food.toLocaleString()}。步军每人各耗 1，马军每人各耗 3。</p>
                <div className="muster-city-list" aria-label="参与征兵分配的城市">
                  {playerCities.map((city) => {
                    const officer = musterOfficers.get(city.id);
                    const allocation = musterAllocationByCity.get(city.id);
                    const remainingRatio = Math.max(0, liubiao196MaxMobilizedPopulationPercent - city.mobilizedPopulationPercent);
                    const remaining = Math.max(0, Math.floor(city.population * remainingRatio / 100 + 1e-8));
                    const cityCost = allocation ? allocation.infantry + allocation.cavalry * 3 : 0;
                    const otherCitiesCost = musterCost - cityCost;
                    const availableGold = Math.max(0, player.resources.gold - otherCitiesCost);
                    const availableFood = Math.max(0, player.resources.food - otherCitiesCost);
                    const goldCapacity = getMusterResourceCapacity(availableGold, musterCavalrySharePercent);
                    const foodCapacity = getMusterResourceCapacity(availableFood, musterCavalrySharePercent);
                    const capacity = officer ? Math.min(remaining, goldCapacity, foodCapacity) : 0;
                    const allocationRatio = allocation && city.population > 0 ? (allocation.infantry + allocation.cavalry) / city.population * 100 : 0;
                    const projectedRatio = city.mobilizedPopulationPercent + allocationRatio;
                    const projectedCity = { ...city, mobilizedPopulationPercent: projectedRatio };
                    return <div className="muster-city-option" key={city.id}>
                      <input id={`muster-city-${city.id}`} type="checkbox" aria-label={`将${city.name}纳入征兵分配`} disabled={!officer} checked={musterIncludedCityIds.includes(city.id)} onChange={() => {
                        setMusterCityAmounts({ ...musterCurrentAmounts, [city.id]: Math.min(capacity, musterCurrentAmounts[city.id]) });
                        setExcludedMusterCityIds(excludedMusterCityIds.includes(city.id) ? excludedMusterCityIds.filter((id) => id !== city.id) : [...excludedMusterCityIds, city.id]);
                      }} />
                      <label htmlFor={`muster-city-${city.id}`}>{city.name} · 当前 {city.mobilizedPopulationPercent.toFixed(1)}% · 可征 {remainingRatio.toFixed(1)}%（{remaining.toLocaleString()}人）</label>
                      <span>{officer ? `执行人物：${officer.name}` : '本城无可用武将，请先调入武将。'}</span>
                      <div className="muster-city-slider">
                        <label htmlFor={`muster-amount-${city.id}`}>征兵人数 <output htmlFor={`muster-amount-${city.id}`}>{((allocation?.infantry ?? 0) + (allocation?.cavalry ?? 0)).toLocaleString()} 人</output></label>
                        <input id={`muster-amount-${city.id}`} aria-label={`${city.name}征兵人数`} type="range" min="0" max={capacity} step="1" disabled={!musterIncludedCityIds.includes(city.id) || capacity === 0} value={(allocation?.infantry ?? 0) + (allocation?.cavalry ?? 0)} onChange={(event) => setMusterCityAmounts({ ...musterCurrentAmounts, [city.id]: Math.min(capacity, Math.max(0, Math.floor(Number(event.target.value) || 0))) })} />
                        <div className="muster-slider-bounds"><span>0 人</span><span>{capacity.toLocaleString()} 人</span></div>
                      </div>
                      <div className="muster-city-constraints recruit-preview">
                        <div>扣除其他城市预算后：黄金 {availableGold.toLocaleString()} · 粮草 {availableFood.toLocaleString()}</div>
                        <div>人口上限 {remaining.toLocaleString()} 人 · 黄金可供 {goldCapacity.toLocaleString()} 人 · 粮草可供 {foodCapacity.toLocaleString()} 人</div>
                        <strong>本城最多可征 {capacity.toLocaleString()} 人</strong>
                        <div>本城预计消耗：黄金 {cityCost.toLocaleString()} · 粮草 {cityCost.toLocaleString()}</div>
                      </div>
                      <span>{allocation ? `步 ${allocation.infantry.toLocaleString()} / 马 ${allocation.cavalry.toLocaleString()} · 治安 ${getLiubiao196CityPublicOrder(projectedCity, frontierTensionActive)} · 增长 ${getLiubiao196CityMonthlyPopulationGrowthRate(projectedCity, frontierTensionActive).toFixed(2)}%` : musterIncludedCityIds.includes(city.id) ? '本次不征兵' : '不参与'}</span>
                    </div>;
                  })}
                </div>
                <p className={`recruit-preview${musterValid ? '' : ' has-error'}`} role="status">
                  本次预计征募：步军 {musterPlannedInfantry.toLocaleString()}、马军 {musterPlannedCavalry.toLocaleString()}；消耗黄金与粮草各 {musterCost.toLocaleString()}。
                  <span>征兵后国库：黄金 {(player.resources.gold - musterCost).toLocaleString()} · 粮草 {(player.resources.food - musterCost).toLocaleString()}</span>
                  {musterPlannedInfantry + musterPlannedCavalry === 0 && <span>{musterIncludedCityIds.length === 0 ? '请选择参与城市。' : '本次征兵人数为零。'}</span>}
                </p>
              </div>
              <footer className="command-modal-footer">
                <button type="button" onClick={() => setIsMusterModalOpen(false)}>取消</button>
                <button className="command-confirm" type="submit" disabled={!musterValid}>确认颁布征兵令</button>
              </footer>
            </form>
          </section>
        </div>}
        {visibleNotification && <NotificationDialog battle={!!battleReport} restoreFallback={() => pauseButtonRef.current}><h2>{visibleNotification.title}</h2>
          {battleReport && <section className="battle-report" aria-label="战斗结果详情">
            <p className="battle-report-date">{battleReport.date.year}年{battleReport.date.month}月{battleReport.date.day}日 · {state.cities.find((city) => city.id === battleReport.targetCityId)?.name}之战
              {battleReport.kind === 'siege'
                ? battleReport.siegeDay === undefined ? ' · 围城天数未记录' : ` · 围城第${battleReport.siegeDay}日`
                : battleReport.kind === 'encounter' ? ' · 遭遇战' : ''}</p>
            {battleReport.kind === 'siege' && <dl className="siege-report-summary" aria-label="围城战报摘要">
              <div><dt>双方与主将</dt><dd>
                攻方 {state.factions.find((faction) => faction.id === battleReport.attackerFactionId)?.name}
                {' / 主将 '}{state.persons.find((person) => person.id === battleReport.commanderId)?.name}
                {'；守方 '}{state.factions.find((faction) => faction.id === battleReport.defenderFactionId)?.name}
                {' / 主将 '}{state.persons.find((person) => person.id === battleReport.defenderCommanderId)?.name ?? '守将未记'}
              </dd></div>
              <div><dt>双方兵力</dt><dd>
                攻 { (battleReport.infantry + battleReport.cavalry + battleReport.navy).toLocaleString()} 人
                {' / '}守 {(battleReport.defenderFixedGarrison + battleReport.defenderMovableGarrison).toLocaleString()} 人
              </dd></div>
              <div><dt>本轮伤亡</dt><dd>
                {battleReport.casualties
                  ? `攻 ${battleAttackerLosses.toLocaleString()} 人 / 守 ${battleDefenderLosses.toLocaleString()} 人`
                  : '未记录'}
              </dd></div>
              <div><dt>城防变化</dt><dd>{(() => {
                const currentFort = state.cities.find((city) => city.id === battleReport.targetCityId)?.fort;
                return currentFort === undefined ? '未记录' : `${currentFort - battleReport.fort}`;
              })()}</dd></div>
              <div><dt>胜负比较</dt><dd>{battleReport.attackPower >= battleReport.defensePower
                ? '攻方战力不低于守方防御，本轮攻方占优'
                : '攻方战力低于守方防御，本轮攻方受挫'}</dd></div>
              <div><dt>当前处置</dt><dd>{visibleNotification.siegeDecision
                ? '待选择：继续围城或撤军' : '本轮无需选择'}</dd></div>
            </dl>}
            <details className="battle-report-details" open={battleReport.kind !== 'siege'}>
              <summary>{battleReport.kind === 'siege' ? '详情' : '完整战报'}</summary>
            {battleReport.factorDetails && battleReport.factorDetails.length > 0 && <div className="battle-report-factors" aria-label="战斗修正明细">
              {battleReport.factorDetails.map((factor, factorIndex) => <span key={`${factor.label}-${factorIndex}`}>{factor.label}：{factor.detail}</span>)}
            </div>}
            <div className="battle-report-sides">
              <section>
                <h3>进攻方 · {state.factions.find((faction) => faction.id === battleReport.attackerFactionId)?.name}</h3>
                <dl>
                  <div><dt>主将</dt><dd>{state.persons.find((person) => person.id === battleReport.commanderId)?.name}</dd></div>
                  <div><dt>副将</dt><dd>{state.persons.find((person) => person.id === battleReport.deputyId)?.name}</dd></div>
                  <div><dt>步军 / 马军 / 水军</dt><dd>{battleReport.infantry.toLocaleString()} / {battleReport.cavalry.toLocaleString()} / {battleReport.navy.toLocaleString()}</dd></div>
                  <div><dt>参战兵力</dt><dd>{(battleReport.infantry + battleReport.cavalry + battleReport.navy).toLocaleString()} 人</dd></div>
                  <div><dt>进攻战力</dt><dd>{battleReport.attackPower.toLocaleString(undefined, { maximumFractionDigits: 2 })}</dd></div>
                  {battleReport.casualties && <>
                    <div><dt>战损兵力</dt><dd>{battleAttackerLosses.toLocaleString()} 人</dd></div>
                    <div><dt>步军 / 马军 / 水军损失</dt><dd>{battleReport.casualties.attackerInfantry.toLocaleString()} / {battleReport.casualties.attackerCavalry.toLocaleString()} / {battleReport.casualties.attackerNavy.toLocaleString()}</dd></div>
                    <div><dt>战后剩余</dt><dd>{(battleReport.infantry + battleReport.cavalry + battleReport.navy - battleAttackerLosses).toLocaleString()} 人</dd></div>
                  </>}
                </dl>
              </section>
              <section>
                <h3>守城方 · {state.factions.find((faction) => faction.id === battleReport.defenderFactionId)?.name}</h3>
                <dl>
                  {battleReport.kind === 'siege' && <div><dt>主将</dt><dd>{state.persons.find((person) =>
                    person.id === battleReport.defenderCommanderId)?.name ?? '守将未记'}</dd></div>}
                  <div><dt>固定守军</dt><dd>{battleReport.defenderFixedGarrison.toLocaleString()} 人</dd></div>
                  <div><dt>可调守军</dt><dd>{battleReport.defenderMovableGarrison.toLocaleString()} 人</dd></div>
                  <div><dt>参战兵力</dt><dd>{(battleReport.defenderFixedGarrison + battleReport.defenderMovableGarrison).toLocaleString()} 人</dd></div>
                  <div><dt>城防</dt><dd>{battleReport.fort}</dd></div>
                  <div><dt>防守战力</dt><dd>{battleReport.defensePower.toLocaleString(undefined, { maximumFractionDigits: 2 })}</dd></div>
                  {battleReport.casualties && <>
                    <div><dt>战损兵力</dt><dd>{battleDefenderLosses.toLocaleString()} 人</dd></div>
                    <div><dt>固定 / 可调守军损失</dt><dd>{battleReport.casualties.defenderFixedGarrison.toLocaleString()} / {battleReport.casualties.defenderMovableGarrison.toLocaleString()}</dd></div>
                    <div><dt>战后剩余</dt><dd>{(battleReport.defenderFixedGarrison + battleReport.defenderMovableGarrison - battleDefenderLosses).toLocaleString()} 人{battleReport.won ? '（被俘）' : '（留守）'}</dd></div>
                  </>}
                </dl>
              </section>
            </div>
            <dl className="battle-report-outcome">
              <div><dt>战斗结果</dt><dd>{battleReport.kind === 'siege'
                ? battleReport.attackPower >= battleReport.defensePower ? '本轮攻方占优' : '本轮攻方受挫'
                : battleReport.won ? '进攻方胜利，城池易主' : '守城方胜利，城池归属不变'}</dd></div>
              <div><dt>战后归属</dt><dd>{state.factions.find((faction) => faction.id === (battleReport.won ? battleReport.attackerFactionId : battleReport.defenderFactionId))?.name}</dd></div>
              <div><dt>进攻部队去向</dt><dd>{(battleReport.infantry + battleReport.cavalry + battleReport.navy - battleAttackerLosses).toLocaleString()} 人{(() => {
                const targetName = state.cities.find((city) => city.id === battleReport.targetCityId)?.name;
                if (battleReport.won) return `驻守${targetName}`;
                const ongoing = battleReport.kind === 'siege' && state.sieges.some((siege) =>
                  siege.factionId === battleReport.attackerFactionId && siege.fromCityId === battleReport.fromCityId
                  && siege.targetCityId === battleReport.targetCityId && siege.commanderId === battleReport.commanderId
                  && (battleReport.siegeDay === undefined || siege.day >= battleReport.siegeDay));
                if (ongoing) return `仍在围攻${targetName}`;
                if (battleReport.kind === 'siege'
                  && battleReport.infantry + battleReport.cavalry + battleReport.navy === battleAttackerLosses) return '全军覆没';
                return `返回${state.cities.find((city) => city.id === battleReport.fromCityId)?.name}`;
              })()}</dd></div>
            </dl>
            {!battleReport.casualties && <p className="battle-report-note">此旧战报未记录战损。</p>}
            </details>
          </section>}
          {visibleNotification.kind === 'diplomacy' && (visibleNotification.id.startsWith('diplomacy-response-')
            ? <p className="notification-note">外交提议已处理，结果已记录在外交文书中。</p>
            : incomingIndependenceRequest
              ? <div className="diplomacy-response" aria-label="独立请求回应">
                <p className="notification-note">{state.factions.find((faction) => faction.id === incomingIndependenceRequest.vassalFactionId)?.name}
                  {' '}请求脱离{state.factions.find((faction) => faction.id === incomingIndependenceRequest.suzerainFactionId)?.name}独立。</p>
                <div className="event-choice-list">
                  <button className="event-choice-button" type="button" aria-label="接受独立请求" onClick={() => respondIndependence('accept')}><strong>接受独立</strong><span>解除附庸关系，不转移城市。</span></button>
                  <button className="event-choice-button" type="button" aria-label="拒绝独立请求" onClick={() => respondIndependence('reject')}><strong>拒绝独立</strong><span>拒绝后以独立为战争理由开战。</span></button>
                </div>
                {incomingIndependenceRequest.status !== 'pending' && <p role="status" className="notification-note">该独立请求已失效，不能回应。</p>}
              </div>
              : playerFacingDiplomacyProposal || playerFacingPeaceProposal
                ? <div className="diplomacy-response" aria-label="外交提议回应">
                  <p className="notification-note">{playerFacingPeaceProposal
                    ? `和约条款：${describePeaceTerm(state, playerFacingPeaceProposal.term)}。`
                    : `${state.factions.find((faction) => faction.id === playerFacingDiplomacyProposal!.fromFactionId)?.name}提出${liubiao196DiplomacyActionLabel(playerFacingDiplomacyProposal!.action)}。`}</p>
                  {playerFacingPeaceProposal && (() => {
                    const war = state.wars.find((item) => item.id === playerFacingPeaceProposal.warId);
                    return war ? <p className="notification-note">战争理由：{warReasonLabels[war.reason]} · 开战日期：{war.startDate.year}-{war.startDate.month}-{war.startDate.day}</p> : null;
                  })()}
                  <div className="event-choice-list">
                    <button className="event-choice-button" type="button" aria-label="接受外交提议" onClick={() => respondVisibleNotice('accept')}><strong>接受</strong><span>回应当前外交提议。</span></button>
                    <button className="event-choice-button" type="button" aria-label="拒绝外交提议" onClick={() => respondVisibleNotice('reject')}><strong>拒绝</strong><span>保留当前外交与战争状态。</span></button>
                  </div>
                  {(playerFacingDiplomacyProposal && playerFacingDiplomacyProposal.status !== 'pending'
                    || playerFacingPeaceProposal && playerFacingPeaceProposal.status !== 'pending')
                    && <p role="status" className="notification-note">该提议已失效，不能回应。</p>}
                </div>
                : <p className="notification-note">提议已发出，等待对方回应；31 日后仍未回应将过期。</p>)}
          {visibleNotification.eventDescription && <p className="notification-note">{visibleNotification.eventDescription}</p>}
          {visibleNotification.siegeDecision
            ? <div className="event-choice-list" aria-label="围城处置选择">
              <p className="notification-note">
                {state.cities.find((city) => city.id === battleReport?.targetCityId)?.name ?? '围城'} · 围城第{visibleNotification.siegeDecision.siegeDay}日 ·
                {' '}{visibleNotification.siegeDecision.reasons.map((reason) => ({
                  'attacker-setback': '攻方受挫',
                  'siege-day': '围城持续',
                  'low-morale': '攻方士气低落',
                  'troop-loss': '攻方损失过重'
                })[reason]).join('、')}
              </p>
              <button className="event-choice-button" type="button" aria-label="继续围城" onClick={() => {
                dispatch({ type: 'continue-siege', factionId: state.playerFactionId, siegeId: visibleNotification.siegeDecision!.siegeId });
              }}><strong>继续围城</strong><span>按常规日结算推进下一轮。</span></button>
              <button className="event-choice-button" type="button" aria-label="撤军" onClick={() => {
                dispatch({ type: 'withdraw-siege', factionId: state.playerFactionId, siegeId: visibleNotification.siegeDecision!.siegeId });
              }}><strong>撤军</strong><span>结束这场围城，按既有撤军损失返回出发城。</span></button>
              <details>
                <summary>围城处置存档</summary>
                <div aria-label="围城处置存档槽位">
                  {[1, 2, 3].map((slot) => <div className="liubiao-slot" key={slot}>
                    <span>槽位 {slot}</span>
                    <button type="button" aria-label={`保存待决槽位 ${slot}`} onClick={() => save(slot)}>保存</button>
                    <button type="button" aria-label={`读取待决槽位 ${slot}`} onClick={() => load(slot)}>读取</button>
                  </div>)}
                </div>
              </details>
            </div>
            : visibleNotification.eventChoices
            ? <div className="event-choice-list">{visibleNotification.eventChoices.map((choice) =>
              <button className="event-choice-button" key={choice.id} type="button" onClick={() => {
                dispatch({ type: 'resolve-random-event', notificationId: visibleNotification.id, choiceId: choice.id });
              }}>
                <strong>{choice.label}</strong><span>{choice.description}</span>
              </button>)}</div>
            : visibleNotification.kind === 'succession-choice'
              ? <div className="event-choice-list">{(visibleNotification.candidatePersonIds ?? []).map((candidateId) => {
                const candidate = state.persons.find((person) => person.id === candidateId);
                if (!candidate) return null;
                const candidateFaction = state.factions.find((faction) => faction.id === candidate.factionId);
                return <button className="event-choice-button" key={candidate.id} type="button" onClick={() => {
                  dispatch({ type: 'choose-successor', personId: candidate.id });
                }}>
                  <strong>{candidate.name}</strong><span>{candidateFaction?.name ?? '在野'} · {state.cities.find((city) => city.id === candidate.cityId)?.name ?? candidate.cityId} · {getLiubiao196PersonAge(candidate, state.date)}岁 · {candidate.health === 'healthy' ? '健康' : candidate.health === 'ill' ? '患病' : '重病'}</span>
                </button>;
              })}</div>
            : <button type="button" onClick={() => {
              dispatch({ type: 'acknowledge-notification', notificationId: visibleNotification.id });
            }}>确认</button>}
          <p className="command-modal-status" role="status">{message}</p>
        </NotificationDialog>}
      </div>
    </main>
  );
}