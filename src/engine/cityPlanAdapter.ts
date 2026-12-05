import plan from '../data/historical_53cities_plan.json';
import { livingWorldDate } from './livingWorldClock';

type Plaque = { id: string; title: string; subtitle: string; actions: string[] };
type PlanCity = { id: string; name: string; faction: string; type: string; histRole: string };
type PlanTemplate = { name: string; sceneImage: string; plaques: Plaque[] };
export type HistoricalTimelineEvent = {
  year: number;
  season: string;
  dayTrigger: number;
  focusCities: string[];
  title: string;
  planHint: string;
};
type HistoricalPlan = { archetypes: Record<string, PlanTemplate>; cities: PlanCity[]; historicalTimeline: HistoricalTimelineEvent[] };
const historicalPlan = plan as HistoricalPlan;

/** Editorial data IDs normalized into the strategic graph's 53 playable IDs. */
export const CITY_ID_ALIASES: Record<string, string> = {
  jingshi: 'shuntian', yingtian: 'nanjing', shanhaiguan: 'shanhai', penghu: 'penghu_tainan',
  jilin: 'jilin_wula', khorchin: 'korchin', tumet: 'guihua', langson: 'lang_son',
  thanglong: 'thang_long', thanhhoa: 'thanh_hoa',
};
const legacyIdFor = new Map(Object.entries(CITY_ID_ALIASES).map(([legacy, current]) => [current, legacy]));
export function normalizeCityId(cityId: string): string { return CITY_ID_ALIASES[cityId] ?? cityId; }
export type CityPlan = PlanCity & PlanTemplate & { repoCityId: string };
export function getCityPlan(repoCityId: string): CityPlan | undefined {
  const normalized = normalizeCityId(repoCityId);
  const city = historicalPlan.cities.find(entry => entry.id === (legacyIdFor.get(normalized) ?? normalized));
  const template = city && historicalPlan.archetypes[city.type];
  return city && template && template.plaques.length === 3 ? { ...city, ...template, repoCityId: normalized } : undefined;
}
export const historicalTimeline: HistoricalTimelineEvent[] = historicalPlan.historicalTimeline.map(event => ({ ...event, focusCities: event.focusCities.map(normalizeCityId) }));
export const historicalCityPlans = historicalPlan.cities;
export function getCityPlanByName(name: string): CityPlan | undefined {
  const city = historicalPlan.cities.find(entry => entry.name === name);
  return city ? getCityPlan(city.id) : undefined;
}
export function getCityNameByRepoId(repoCityId: string): string {
  return getCityPlan(repoCityId)?.name ?? repoCityId;
}
/** Single-source historical alert derived strictly from livingWorldClock day (no separate clock). */
export function getActiveHistoricalAlert(day: number): { event: HistoricalTimelineEvent; status: 'upcoming' | 'active'; daysUntil: number } {
  const clockDay = livingWorldDate(day).day;
  const sorted = [...historicalTimeline].sort((a, b) => a.dayTrigger - b.dayTrigger);
  const upcomingSoon = sorted.find(item => item.dayTrigger > clockDay && item.dayTrigger - clockDay <= 90);
  if (upcomingSoon) return { event: upcomingSoon, status: 'upcoming', daysUntil: upcomingSoon.dayTrigger - clockDay };
  const active = [...sorted].reverse().find(item => item.dayTrigger <= clockDay);
  if (active) return { event: active, status: 'active', daysUntil: 0 };
  const first = sorted[0];
  return { event: first, status: 'upcoming', daysUntil: Math.max(0, first.dayTrigger - clockDay) };
}
