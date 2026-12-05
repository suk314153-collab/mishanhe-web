import { describe, expect, it } from 'vitest';
import { createInitialDemographics } from './cityDemographics';
import {
  applyGrandCaseVerdict,
  applyPrologueChoicesToCampaign,
  CHONGZHEN_THREE_CASES,
  createInitialThreeCasesState,
  getDueAutoPopCase,
  QIANQING_PROLOGUE_BEATS,
} from './dramaticArcs';
import { createImperialCabinet } from './imperialCabinet';
import { createInitialResearchState } from './imperialResearch';
import type { Arsenal, MilitaryUnit } from './militaryTraining';
import { createMingFiscalState } from './mingFiscalModel';

function makeArsenal(): Arsenal {
  return { polearmsArmor: 180000, musketsPowder: 90000, heavyCannonsCarts: 24000, heavyCavalryHorses: 36000 };
}

function makeTraining(): Record<string, MilitaryUnit> {
  return {
    shuntian: { troops: 40000, training: 45, tier: 'weisuo' },
    ningyuan: { troops: 20000, training: 65, tier: 'musketeers' },
    shanhai: { troops: 15000, training: 60, tier: 'pikemen' },
  };
}

describe('Dramatic Prologue & Chongzhen Year 1 Three Linked Cases', () => {
  it('defines 5 Qianqing Palace dramatic beats with 3 interactive life-or-death decisions and applies T0 buffs', () => {
    const choiceBeats = QIANQING_PROLOGUE_BEATS.filter(b => b.choiceKey);
    expect(choiceBeats).toHaveLength(3);

    const fiscal = createMingFiscalState();
    const arsenal = makeArsenal();
    const training = makeTraining();
    const demographics = createInitialDemographics();
    const research = createInitialResearchState();
    const cabinet = createImperialCabinet();
    const moraleShift: Record<string, number> = {};

    const baseTaicang = fiscal.taicangSilver;
    const baseNeitang = fiscal.neitangSilver;

    const logs = applyPrologueChoicesToCampaign(
      { step1: 'test_eunuch', step2: 'seize_tally', step3: 'edict_firearms' },
      { fiscal, arsenal, training, demographics, research, cabinet, moraleShift },
    );

    expect(logs).toHaveLength(3);
    expect(fiscal.neitangSilver).toBeCloseTo(baseNeitang + 6, 1);
    expect(fiscal.taicangSilver).toBeCloseTo(baseTaicang + 5, 1);
    expect(research.slots[0].activeNodeId).toBe('art_banjiu_musket');
    expect(training.ningyuan.training).toBe(73);
    expect(moraleShift.ningyuan).toBeGreaterThanOrEqual(6);
  });

  it('propagates butterfly effects across Case 1 (Wei), Case 2 (Platform Recall), and Case 3 (Shaanxi Mutiny)', () => {
    const fiscal = createMingFiscalState();
    const arsenal = makeArsenal();
    const training = makeTraining();
    const demographics = createInitialDemographics();
    const cabinet = createImperialCabinet();
    const moraleShift: Record<string, number> = {};
    const storyFlags = new Set<string>();

    let state = createInitialThreeCasesState();
    expect(getDueAutoPopCase(state, 3)).toBe('case_wei_faction');

    // Case 1: Choose blackbox_leash -> unlocks special Prince blackmail bonus in Case 3!
    const r1 = applyGrandCaseVerdict(state, 'case_wei_faction', 'blackbox_leash', {
      fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags,
    });
    state = r1.nextState;
    expect(state.butterflyFlags).toContain('wei_blackbox_leash');

    // Case 2: Choose pragmatic_pact -> saves silver and adds 1,200 heavy cannons
    const cannonsBefore = arsenal.heavyCannonsCarts;
    const r2 = applyGrandCaseVerdict(state, 'case_yuan_platform', 'pragmatic_pact', {
      fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags,
    });
    state = r2.nextState;
    expect(arsenal.heavyCannonsCarts).toBe(cannonsBefore + 1200);
    expect(storyFlags.has('pidao_secured')).toBe(true);

    // Case 3: Verify Case 1's wei_blackbox_leash alters Case 3's force_princes verdict to net +4.0万两!
    const case3 = CHONGZHEN_THREE_CASES[2];
    const flagsSet = new Set(state.butterflyFlags);
    const princeVerdict = case3.verdicts(flagsSet).find(v => v.id === 'force_princes')!;
    expect(princeVerdict.title).toContain('黑匣逼捐');

    const taicangBefore3 = fiscal.taicangSilver;
    const r3 = applyGrandCaseVerdict(state, 'case_shaanxi_mutiny', 'force_princes', {
      fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags,
    });
    state = r3.nextState;
    expect(fiscal.taicangSilver).toBeCloseTo(taicangBefore3 + 4.0, 1);
    expect(Object.keys(state.resolvedVerdicts)).toHaveLength(3);
  });

  it('allows recruiting Li Zicheng and post-station soldiers into Yan-an garrison in Case 3', () => {
    const fiscal = createMingFiscalState();
    const arsenal = makeArsenal();
    const training = makeTraining();
    const demographics = createInitialDemographics();
    const cabinet = createImperialCabinet();
    const moraleShift: Record<string, number> = {};
    const storyFlags = new Set<string>();
    let addedSoldiers = 0;

    const state = createInitialThreeCasesState();
    applyGrandCaseVerdict(state, 'case_shaanxi_mutiny', 'enlist_postmen', {
      fiscal,
      arsenal,
      training,
      demographics,
      cabinet,
      moraleShift,
      storyFlags,
      addYanAnGarrison: n => { addedSoldiers += n; },
    });

    expect(addedSoldiers).toBe(3000);
    expect(demographics.yanan.droughtSeverity).toBe(0);
    expect(demographics.yanan.fledPopWan).toBe(0);
    expect(storyFlags.has('li_recruited')).toBe(true);
  });

  it('propagates Case 2/3 butterfly flags into Case 4 (Jisi Siege) and Case 5 (Deng-Lai Artillery Mutiny)', () => {
    expect(CHONGZHEN_THREE_CASES).toHaveLength(8);
    const fiscal = createMingFiscalState();
    fiscal.taicangSilver = 120;
    const arsenal = makeArsenal();
    const training = makeTraining();
    const demographics = createInitialDemographics();
    const cabinet = createImperialCabinet();
    const moraleShift: Record<string, number> = {};
    const storyFlags = new Set<string>();
    let slot3Unlocked = false;
    let tensionDelta = 0;

    let state = createInitialThreeCasesState();
    // Path A: Pragmatic pact + Shaanxi enlisted -> Jisi counterattack victory -> Deng-Lai blockade rescues cannons & unlocks Slot 3!
    state = applyGrandCaseVerdict(state, 'case_wei_faction', 'core_only', { fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags }).nextState;
    state = applyGrandCaseVerdict(state, 'case_yuan_platform', 'pragmatic_pact', { fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags }).nextState;
    state = applyGrandCaseVerdict(state, 'case_shaanxi_mutiny', 'enlist_postmen', { fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags }).nextState;

    const horsesBefore = arsenal.heavyCavalryHorses;
    state = applyGrandCaseVerdict(state, 'case_jisi_siege', 'trust_and_counterattack', {
      fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags,
    }).nextState;
    expect(state.butterflyFlags).toContain('jisi_victory');
    expect(arsenal.heavyCavalryHorses).toBe(horsesBefore + 3000);

    const cannonsBefore = arsenal.heavyCannonsCarts;
    state = applyGrandCaseVerdict(state, 'case_denglai_mutiny', 'save_sun_blockade_sea', {
      fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags,
      unlockThirdResearchSlot: () => { slot3Unlocked = true; },
    }).nextState;
    expect(slot3Unlocked).toBe(true);
    expect(arsenal.heavyCannonsCarts).toBe(cannonsBefore + 2400);
    expect(Object.keys(state.resolvedVerdicts)).toHaveLength(5);

    // Path B: Imprisoning Yuan Chonghuan in Case 4 spikes cost/severity in Case 5, and executing Sun Yuanhua spikes world tension!
    let tragicState = createInitialThreeCasesState();
    tragicState = applyGrandCaseVerdict(tragicState, 'case_yuan_platform', 'grant_sword', { fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags }).nextState;
    tragicState = applyGrandCaseVerdict(tragicState, 'case_jisi_siege', 'imprison_yuan', { fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags }).nextState;
    expect(tragicState.butterflyFlags).toContain('jisi_imprison_yuan');

    const case5 = CHONGZHEN_THREE_CASES[4];
    expect(case5.causalEcho(new Set(tragicState.butterflyFlags))).toContain('袁崇焕下狱磔死');
    applyGrandCaseVerdict(tragicState, 'case_denglai_mutiny', 'execute_sun_lose_cannons', {
      fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags,
      addWorldTension: d => { tensionDelta += d; },
    });
    expect(tensionDelta).toBe(18);
  });

  it('completes Cases 6 (Xingyang/Julu), 7 (Song-Jin), and 8 (Southern Crown Prince) with full 8-case butterfly payoff', () => {
    const fiscal = createMingFiscalState();
    fiscal.taicangSilver = 150;
    const arsenal = makeArsenal();
    const training = makeTraining();
    const demographics = createInitialDemographics();
    const cabinet = createImperialCabinet();
    const moraleShift: Record<string, number> = {};
    const storyFlags = new Set<string>();
    let luPromoted = false;
    let beijingReinforced = 0;

    let state = createInitialThreeCasesState();
    state = applyGrandCaseVerdict(state, 'case_wei_faction', 'core_only', { fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags }).nextState;
    state = applyGrandCaseVerdict(state, 'case_yuan_platform', 'pragmatic_pact', { fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags }).nextState;
    state = applyGrandCaseVerdict(state, 'case_shaanxi_mutiny', 'enlist_postmen', { fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags }).nextState;
    state = applyGrandCaseVerdict(state, 'case_jisi_siege', 'trust_and_counterattack', { fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags }).nextState;
    state = applyGrandCaseVerdict(state, 'case_denglai_mutiny', 'save_sun_blockade_sea', { fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags }).nextState;

    // Case 6: Rescue Lu Xiangsheng at Julu -> promotes Lu Xiangsheng & captures +4,000 horses via Case 5 firearms combo!
    const horsesBefore6 = arsenal.heavyCavalryHorses;
    state = applyGrandCaseVerdict(state, 'case_xingyang_julu', 'save_lu_crush_raid', {
      fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags,
      promoteLuXiangshengToWar: () => { luPromoted = true; },
    }).nextState;
    expect(luPromoted).toBe(true);
    expect(arsenal.heavyCavalryHorses).toBe(horsesBefore6 + 4000);
    expect(state.butterflyFlags).toContain('julu_lu_saved');

    // Case 7: Song-Jin Bijiashan supply line held with Lu Xiangsheng + Deng-Lai cannons discount (-4.5万两) & clears Ningyuan arrears!
    const taicangBefore7 = fiscal.taicangSilver;
    state = applyGrandCaseVerdict(state, 'case_songjin_decisive', 'defend_bijiashan_supply', {
      fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags,
    }).nextState;
    expect(fiscal.taicangSilver).toBeCloseTo(taicangBefore7 - 4.5, 1);
    expect(fiscal.ningyuanArrearsWan).toBe(0);
    expect(state.butterflyFlags).toContain('songjin_held');

    // Case 8: Confiscate corrupt nobles Zhou Kui & Chen Yan (+22万 total silver & +6,000 Beijing elite guards) or Dual Capitals!
    const totalSilverBefore8 = fiscal.taicangSilver + fiscal.neitangSilver;
    state = applyGrandCaseVerdict(state, 'case_southern_heir', 'confiscate_nobles_defend_beijing', {
      fiscal, arsenal, training, demographics, cabinet, moraleShift, storyFlags,
      addCityGarrison: (_id, n) => { beijingReinforced += n; },
    }).nextState;
    expect(fiscal.taicangSilver + fiscal.neitangSilver).toBeCloseTo(totalSilverBefore8 + 22, 1);
    expect(beijingReinforced).toBe(6000);
    expect(Object.keys(state.resolvedVerdicts)).toHaveLength(8);
  });
});
