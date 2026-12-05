import { describe, expect, it } from 'vitest';
import { advanceFocusDays, createFocusTreeState, startNationalFocus } from './nationalFocusTree';
import { advanceProductionDays, assignProductionLine, createProductionState, unlockProductionSlots } from './productionLines';
import { addWorldTension, advanceDiplomacyDays, annexPower, createDiplomacyState, declareWar, enableEndlessSandbox, establishTributary, reachJiashenDay, startJustifyWar } from './worldTensionDiplomacy';
import { advanceArmyDay, advanceNavalInvasion, hasSupplyConnection, resolveCombatBubble, resolveOrgCollapse, startNavalInvasion, type Army } from './frontlineCombat';

describe('stage five HOI4 grand-strategy engines', () => {
  it('completes one 60-day focus, enforces exclusive paths, and advances both hostile AI trees every 65 days', () => {
    const tree = createFocusTreeState();
    expect(startNationalFocus(tree, 'focus_imperial_will')).toEqual({ ok: true });
    expect(startNationalFocus(tree, 'focus_scholar_cabinet')).toEqual({ ok: false, reason: 'FOCUS_ACTIVE' });
    expect(advanceFocusDays(tree, 59).completed).toBeUndefined();
    expect(advanceFocusDays(tree, 1).completed).toBe('focus_imperial_will');
    expect(startNationalFocus(tree, 'focus_scholar_cabinet')).toEqual({ ok: false, reason: 'MUTUALLY_EXCLUSIVE' });
    expect(advanceFocusDays(tree, 4).aiAggressions).toBe(0);
    expect(advanceFocusDays(tree, 1).aiAggressions).toBe(2);
  });

  it('raises continuous production from 35% to 100% and resets a switched forge to 30%', () => {
    const production = createProductionState(); expect(production.lines).toHaveLength(3);
    expect(assignProductionLine(production, 'forge-1', 'musketsPowder')).toBe(true);
    expect(production.lines[0].efficiency).toBe(.35); advanceProductionDays(production, 65);
    expect(production.lines[0].efficiency).toBe(1); assignProductionLine(production, 'forge-1', 'heavyCannonsCarts');
    expect(production.lines[0].efficiency).toBe(.30); expect(unlockProductionSlots(production, 3)).toBe(6);
  });

  it('moves tension from 22 to total war at 65, justifies for 60 days, and enables tributary, annexation and endless sandbox', () => {
    const diplomacy = createDiplomacyState(); expect(diplomacy.worldTension).toBe(22);
    expect(addWorldTension(diplomacy, 43)).toBe(65); expect(diplomacy.totalWar).toBe(true);
    expect(startJustifyWar(diplomacy, 'mongols')).toBe(true); expect(advanceDiplomacyDays(diplomacy, 59)).toBe(false); expect(advanceDiplomacyDays(diplomacy, 1)).toBe(true); expect(declareWar(diplomacy, 'mongols')).toBe(true);
    expect(establishTributary(diplomacy, 'korea')).toBe(true); expect(annexPower(diplomacy, 'annam')).toBe(true);
    expect(enableEndlessSandbox(diplomacy)).toBe(false); expect(reachJiashenDay(diplomacy, 5923)).toBe(true); expect(enableEndlessSandbox(diplomacy)).toBe(true);
  });

  it('reports red/yellow/green combat, retreats with a route, destroys a cut-off army and loots 30% arms', () => {
    const attacker: Army = { id: 'ming', nation: 'ming', city: 'ningyuan', troops: 5000, org: 90, artillery: 20, commander: 10 };
    const defender: Army = { id: 'jin', nation: 'jin', city: 'liaoyang', troops: 5000, org: 20, artillery: 0 };
    expect(resolveCombatBubble(attacker, defender).color).toBe('green'); expect(resolveCombatBubble({ ...attacker, org: 50, commander: 0, artillery: 0 }, { ...defender, org: 50 }).color).toBe('yellow'); expect(resolveCombatBubble({ ...attacker, org: 0, commander: 0, artillery: 0 }, { ...defender, org: 100 }).color).toBe('red');
    const retreating: Army = { ...defender, org: 0 }; const arsenal = { polearmsArmor: 0, musketsPowder: 0, heavyCavalryHorses: 0, heavyCannonsCarts: 0 };
    expect(resolveOrgCollapse(retreating, ['shengjing'], arsenal).outcome).toBe('retreat'); expect(retreating.city).toBe('shengjing');
    const trapped: Army = { ...defender, org: 0, equipment: { musketsPowder: 1000, heavyCavalryHorses: 100, heavyCannonsCarts: 10 } };
    expect(advanceArmyDay(trapped, false).combatMultiplier).toBe(.55); const result = resolveOrgCollapse(trapped, [], arsenal);
    expect(result).toMatchObject({ outcome: 'destroyed', loot: { musketsPowder: 300, heavyCavalryHorses: 30, heavyCannonsCarts: 3 } }); expect(arsenal.musketsPowder).toBe(300);
    expect(hasSupplyConnection('front', { capital: 'beijing', friendlyCities: ['beijing'], landLinks: { front: ['road'], road: ['beijing'] } })).toBe(true);
  });

  it('prepares a naval landing for exactly 35 days and doubles its capacity with navy doctrine', () => {
    const invasion = startNavalInvasion('dengzhou', 'lushun', 10000, true, true); expect(invasion).toBeDefined();
    expect(advanceNavalInvasion(invasion!, 34)).toBe(false); expect(advanceNavalInvasion(invasion!, 1)).toBe(true);
    expect(startNavalInvasion('tianjin', 'busan', 20000, true, true)).toBeUndefined(); expect(startNavalInvasion('tianjin', 'busan', 20000, true, true, true)).toBeDefined();
  });
});
