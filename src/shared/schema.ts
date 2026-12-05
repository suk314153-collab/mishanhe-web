export interface ProvinceCityRecord {
  province: string;
  cityId: string;
  name: string;
  isBenchmark5: boolean;
  coordinates: { x: number; y: number };
  landmarkDesc: string;
  weatherType: string;
  strategicRole: string;
  initialSeasonTax: number;
  initialGrainDays: number;
  initialGrainShi: number;
  initialMorale: number;
  defenseScore: number;
  dioramaAssets: string[];
}

export interface TopLeftSummary {
  treasurySilver: number; taicangSilver: number; neitangSilver: number; netSeasonTax: number;
  courtStability: number; imperialPrestige: number; officialEfficiency: number; transitLossRate: number;
  totalGrain: number; netSeasonGrainDelta: number; civilMoraleAvg: number; borderDefenseAvg: number;
  lowestMoraleCities: Array<{ cityId: string; name: string; province: string; metricLabel: '民心' | '军心'; score: number; crisisTag: string }>;
}

export interface StoryEventNode { id: string; chapter: '止血' | '换血' | '立铁规兴实学'; title: string; prerequisite?: string; cityIds: string[]; description: string; }
export type TimeSpeedMode = 'paused' | 'normal' | 'fast' | 'urge_courier';
