import { describe, expect, it } from 'vitest';
import { getActiveHistoricalAlert, getCityNameByRepoId, getCityPlan, historicalTimeline, normalizeCityId } from './cityPlanAdapter';
import { WORLD53 } from './world53Graph';

describe('city plan adapter', () => {
  it('normalizes the ten editorial aliases', () => {
    expect(Object.entries({ jingshi:'shuntian', yingtian:'nanjing', shanhaiguan:'shanhai', penghu:'penghu_tainan', jilin:'jilin_wula', khorchin:'korchin', tumet:'guihua', langson:'lang_son', thanglong:'thang_long', thanhhoa:'thanh_hoa' }).every(([from, to]) => normalizeCityId(from) === to)).toBe(true);
  });
  it('covers all 53 cities with scene, historical role, and three plaques', () => {
    const plans = Object.keys(WORLD53.cities).map(getCityPlan);
    expect(plans).toHaveLength(53); expect(plans.every(Boolean)).toBe(true);
    for (const city of plans) { expect(city?.sceneImage).toMatch(/^\/assets\//); expect(city?.histRole.length).toBeGreaterThan(0); expect(city?.plaques).toHaveLength(3); }
    expect(getCityPlan('shengjing')?.sceneImage).toBe('/assets/city_foreign_bright.jpg');
  });
  it('normalizes every timeline focus city into the playable graph', () => {
    expect(historicalTimeline).toHaveLength(6);
    for (const event of historicalTimeline) for (const cityId of event.focusCities) expect(WORLD53.cities[cityId]).toBeDefined();
  });
  it('derives a single-source historical alert from livingWorldClock day', () => {
    const opening = getActiveHistoricalAlert(0);
    expect(opening.status).toBe('upcoming');
    expect(opening.daysUntil).toBe(15);
    expect(opening.event.focusCities).toContain('ningyuan');
    expect(getCityNameByRepoId('ningyuan')).toBe('宁远');
    expect(getCityNameByRepoId('shuntian')).toBe('京师');

    const jisiAlert = getActiveHistoricalAlert(580);
    expect(jisiAlert.status).toBe('upcoming');
    expect(jisiAlert.event.focusCities).toContain('shuntian');
    expect(jisiAlert.event.title).toContain('己巳之变');

    const finalStage = getActiveHistoricalAlert(3850);
    expect(finalStage.status).toBe('active');
    expect(finalStage.event.focusCities).toEqual(['xian', 'xiangyang']);
  });
});
