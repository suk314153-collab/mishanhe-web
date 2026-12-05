import { GovernanceKernel } from '../core';
import { restoreGovernanceSave } from '../core/governanceSave';

export type AtlasScenario = 'normal' | 'shortfall';
export const atlasSaveKey = 'mishanhe.atlas.save';
type SaveStorage = Pick<Storage, 'getItem' | 'setItem'>;

function startNew() {
  return { normal: new GovernanceKernel(), shortfall: new GovernanceKernel('embezzlement_6000') };
}

export function openAtlasSave(getStorage: () => SaveStorage = () => window.localStorage) {
  let sessions = startNew();
  let active: AtlasScenario = 'normal';
  let storage: SaveStorage | undefined;
  let base: string | null = null;
  let blocked = '';

  try {
    storage = getStorage();
    base = storage.getItem(atlasSaveKey);
  } catch {
    blocked = '本地存档不可用，刷新会丢失本次进度。';
  }
  if (base !== null) {
    try {
      const data = JSON.parse(base);
      if (data.version !== 1 || (data.active !== 'normal' && data.active !== 'shortfall')) throw new Error('未知档案版本');
      sessions = {
        normal: restoreGovernanceSave(data.normal, 'normal_relief'),
        shortfall: restoreGovernanceSave(data.shortfall, 'embezzlement_6000'),
      };
      active = data.active;
    } catch {
      blocked = '案卷无法读取，原存档已保留。本局未写入。';
    }
  }

  function write(scenario: AtlasScenario) {
    if (blocked) return blocked;
    try {
      if (storage!.getItem(atlasSaveKey) !== base) return '另一窗口已更新案卷，本局未写入。';
      const next = JSON.stringify({ version: 1, active: scenario,
        normal: sessions.normal.getSave(), shortfall: sessions.shortfall.getSave() });
      storage!.setItem(atlasSaveKey, next);
      base = next;
      return '';
    } catch {
      return '本次进度未能保存，请在当前页面继续。';
    }
  }

  return { sessions, active, restored: base !== null && !blocked, warning: blocked, write };
}
