import { resolveAsset } from '../resolveAsset';
import { useState } from 'react';
import { PureDialogueOverlay } from './PureDialogueOverlay';
import './openingPrologue.css';

const SCENES: ReadonlyArray<{ eyebrow: string; text: string }> = [
  {
    eyebrow: '天启七年八月廿二 · 乾清宫大渐',
    text: '龙榻药气沉沉，大行皇帝攥紧十七岁信王朱由检的手腕：「来，吾弟当为尧舜……恪谨忠贞，魏忠贤辈尚可任使，亦宜早图。」',
  },
  {
    eyebrow: '信邸入宫 · 袖底冷饼',
    text: '殿外东厂番子提灯巡廊，刀鞘轻擦丹墀。少年新君屏退司礼监呈上的玉盘珍羞，只从袖底取出周妃烙的两枚冷麦饼，就着残茶咽下。',
  },
  {
    eyebrow: '三更盘库 · 五月生死线',
    text: '户部黄册摊开于烛下：天下岁入号称千六百万，实解太仓仅七百八十万两；太仓加内帑现银不过百八十三万两——只够大明喘息五个月。',
  },
  {
    eyebrow: '四更羽书 · 两线同焚',
    text: '八百里加急连夜撞开东华门：辽东宁远缺饷四月，戍卒抱甲夜噪；陕北延安赤地千里，饥民剥榆皮充饥，裁撤驿卒已聚于东关。',
  },
  {
    eyebrow: '五更惊梦 · 甲申幻影',
    text: '烛花爆裂刹那，恍有十七年后的风雪掠过御案——九门炮响、百官散尽、煤山孤槐。少年天子猛然按住宝玺，指节尽白。',
  },
  {
    eyebrow: '乾纲立誓 · 实收归档',
    text: '「朕非亡国之君，岂容诸臣误我社稷！」这一世，太仓每一两出入、九边每一营兵额、江南每一亩隐田，皆须三证对勘、实收见效！',
  },
  {
    eyebrow: '崇祯元年 · 立春升殿',
    text: '晨曦破开紫禁云霭，奉天门净鞭三响震彻丹陛，内阁六部与厂卫八席俯首候旨——陛下，请升殿视朝！',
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
