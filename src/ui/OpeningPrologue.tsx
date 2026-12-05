import { resolveAsset } from '../resolveAsset';
import { useState } from 'react';
import { PureDialogueOverlay } from './PureDialogueOverlay';
import './openingPrologue.css';

const SCENES: ReadonlyArray<{ eyebrow: string; text: string }> = [
  {
    eyebrow: '天启七年八月廿二 · 乾清宫大渐',
    text: '龙榻药气沉沉，大行皇帝攥紧十七岁信王朱由检的手腕：「来，吾弟当为尧舜……」榻旁司礼监王体乾垂目侍立，眼风在君臣之间暗自打量。',
  },
  {
    eyebrow: '深夜入宫 · 袖藏周妃冷麦饼',
    text: '宫墙外东厂魏忠贤与锦衣卫田尔耕提灯巡夜，刀鞘轻擦丹墀。少年新君连宫中一口茶膳都不敢沾，只从袖底摸出周妃亲烙的两枚冷麦饼，就着冷水强咽。',
  },
  {
    eyebrow: '三更盘库 · 百八十三万生死账',
    text: '烛下摊开户部黄册：天下岁入号称千六百万，实解太仓不过七百八十万；太仓加内帑现银合共仅 183 万两——只够大明喘息五个月。',
  },
  {
    eyebrow: '四更羽书 · 辽陕两线同焚',
    text: '八百里加急连夜撞开东华门：宁远毕自肃缺饷四月，戍卒抱甲夜噪；陕北延安赤地千里，饥民剥榆皮充饥，裁撤驿卒已聚于东关。',
  },
  {
    eyebrow: '五更惊梦 · 煤山孤槐幻影',
    text: '烛花爆裂刹那，恍有十七年后的风雪掠过御案——九门炮响、百官散尽、煤山孤槐。少年天子猛然按住宝玺，指节尽白。',
  },
  {
    eyebrow: '雷霆换血 · 逆党伏法',
    text: '入冬以后，魏忠贤押赴凤阳，五虎田尔耕与司礼王体乾免官逮治；新朝起用毕自严、徐光启、王洽、曹化淳、骆养性分掌六部厂卫，每一两银粮皆须三证归档！',
  },
  {
    eyebrow: '崇祯元年二月 · 奉天门升殿',
    text: '晨曦破开紫禁云霭，净鞭三响震彻丹陛，新朝八席重臣俯首候旨——太仓生死倒计时已起，陛下请升殿视朝！',
  },
];

export const PROLOGUE_SKIP_KEY = 'mishanhe_prologue_done_v1';

export function hasSeenPrologue() {
  try {
    return localStorage.getItem(PROLOGUE_SKIP_KEY) === '1';
  } catch {
    return false;
  }
}

export function OpeningPrologue({ onDone }: { onDone: (skipped: boolean) => void }) {
  const [scene, setScene] = useState(0);
  const finish = (skipped: boolean) => {
    try {
      localStorage.setItem(PROLOGUE_SKIP_KEY, '1');
    } catch {
      /* ignore private mode */
    }
    onDone(skipped);
  };
  const current = SCENES[scene];
  return (
    <main className="opening-prologue" aria-label="甲申惊梦序章">
      <img className="prologue-image" src={resolveAsset('/assets/prologue_qianqing.jpg')} alt="" />
      <div className="prologue-dialogue-shade" />
      <PureDialogueOverlay
        speaker={current.eyebrow}
        line={current.text}
        index={scene}
        total={SCENES.length}
        onSkip={() => finish(true)}
        onNext={() => (scene === SCENES.length - 1 ? finish(false) : setScene(scene + 1))}
      />
    </main>
  );
}
