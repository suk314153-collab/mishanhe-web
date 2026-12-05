import { resolveAsset } from "../resolveAsset";
import { useEffect, useRef, useState } from "react";
import {
  formatMingDate,
  GovernanceKernel,
  type CourtKnownSnapshot,
  type RegionId,
} from "../core";
import { TopLeftEmperorBar } from "../ui/TopLeftEmperorBar";
import type { TopLeftSummary } from "../shared/schema";
import {
  SandtableCampaignEngine,
  type TiangongTrack,
} from "../core/sandtableEngine";
import cityRecords from "../data/provinces_cities.json";
import "./imperialSandtable.css";
import "./imperialSandtablePolish.css";

type Act = 1 | 2 | 3;
type Plea = {
  region: RegionId;
  title: string;
  request: string;
  policy: string;
  portrait: string;
  pin: string;
};
const tiangongLines: { track: TiangongTrack; title: string; steward: string; token: string; tiers: string[] }[] = [
  { track: "agri", title: "农水抗灾线", steward: "徐光启督造 · 粮产 +2.4万石/阶", token: "token_tech_agri.png", tiers: ["人力水桶", "泰西龙尾螺旋水车", "番薯耐旱良种"] },
  { track: "craft", title: "百工暴富线", steward: "宋应星实勘图谱 · 税银 +2.6万/季/阶", token: "token_tech_craft.png", tiers: ["手摇小纺车", "水力大纺车与花楼织机", "晋铁高炉与景德官窑"] },
  { track: "navy", title: "远洋巨舶线", steward: "督饷水师 · 海银 +3.2万/季/阶", token: "token_tech_navy.png", tiers: ["沿海小船", "多桅硬帆尖底大福船", "武装宝船与西洋海图"] },
  { track: "artillery", title: "神机火器线", steward: "汤若望／毕懋康督铸 · 边防 +12/阶", token: "token_tech_artillery.png", tiers: ["旧铁铳", "自生火铳与震天雷", "西洋红夷重炮与棱堡"] },
];
function industryCopy(cityId: string) {
  if (["suzhou", "hangzhou"].includes(cityId)) return ["扩建官督织染大坊·疏浚漕埠", "运银船 1艘变3艘 · 岁贡 +2.8万/季"];
  if (["taiyuan", "datong"].includes(cityId)) return ["开凿竖井煤矿与炼铁高炉", "商税 +1.8万/季 · 铸红夷大炮半价"];
  if (["yanan", "kaifeng"].includes(cityId)) return ["筑石堰开垦军屯熟田", "穷省变产粮仓 · 存粮 +28日"];
  if (["yuegang", "guangzhou"].includes(cityId)) return ["扩建督饷验银深水坞", "归港番银翻番 · 岁入 +3.0万/季"];
  return ["增筑包砖炮台与军械局", "城防大涨 · 省冗饷 +2.2万/季"];
}
const pleas: Plea[] = [
  {
    region: "yanan",
    title: "陕抚急奏",
    request: "泣求四锭救荒",
    policy: "yanan_relief",
    portrait: "minister_shaanxi.png",
    pin: "延安府",
  },
  {
    region: "ningyuan",
    title: "辽抚急讨",
    request: "请饷五锭固边",
    policy: "ningyuan_pay_arrears",
    portrait: "minister_liaodong.png",
    pin: "宁远卫",
  },
  {
    region: "suzhou",
    title: "苏松请缓",
    request: "恳宽三锭苏民",
    policy: "suzhou_defer_arrears",
    portrait: "minister_jiangnan.png",
    pin: "苏州府",
  },
];
const pins: { id: string; region?: RegionId; label: string; note: string }[] = [
  { id: "beijing", label: "京师顺天", note: "御案总览·太仓与内帑" },
  {
    id: "ningyuan",
    region: "ningyuan",
    label: "宁远卫",
    note: "毕自肃·朱梅守御",
  },
  { id: "yanan", region: "yanan", label: "延安府", note: "饥·危" },
  { id: "suzhou", region: "suzhou", label: "苏州府", note: "河工与机杼" },
  { id: "yuegang", region: "yuegang", label: "海澄月港", note: "南洋商路巡护" },
];
const actAsset: Record<Act, string> = {
  1: "yanan_act1_famine.jpg",
  2: "yanan_act2_rescue.jpg",
  3: "yanan_act3_prosperity.jpg",
};
const coreCity = {
  beijing: "shuntian",
  ningyuan: "ningyuan",
  yanan: "yanan",
  suzhou: "suzhou",
  yuegang: "yuegang",
} as const;
const phaseName: Record<Act, string> = {
  1: "0_crisis",
  2: "1_relief",
  3: "2_prosperous",
};
const memorials: Record<string, string> = {
  shuntian: "曹于汴请核漕闸仓粮，三证拿问追赃。",
  ningyuan: "毕自肃、朱梅急请宁远营饷，守御未敢稍懈。",
  yanan: "岳和声急陈延安旱荒，请发太仓赈银。",
  suzhou: "毕自严请清苏松火耗，宽民力而核豪右。",
  yuegang: "熊文灿请增发东西洋船引，验引护航收银。",
};

const memorialDetails: Record<string, string> = {
  shuntian: "通惠河闸宜按时启闭，京仓漕米先济近畿军民。",
  ningyuan: "塞外风雪骤紧，炉火与甲械须同营饷一道续给。",
  yanan: "西路驿卒缺饷，请发太仓银，设粥厂、通粮道。",
  suzhou: "织机与漕船不宜同日加派，先清火耗，再宽苏松民力。",
  yuegang: "吕宋番银、暹罗广南籴米、东京铜料，皆须验引护航。",
  xian: "关中仓廪宜接济陕北，沿途驿铺逐站验明粮牌。",
  datong: "边堡草料与军械分册稽核，勿使转运折耗侵及戍卒。",
  taiyuan: "晋阳盐粮并计，山道车马先保灾县脚户。",
  denglai: "登莱海防昼夜巡哨，军饷按哨册核发。",
  kaifeng: "河堤与仓廒同修，先保渡口粮路不断。",
  wuchang: "江汉舟楫调度有序，水次仓粮可接邻省急需。",
  hangzhou: "湖港丝业缓征一季，留民间机杼以复税源。",
  nanchang: "赣江米船分批北上，沿岸义仓逐仓报数。",
  chengdu: "蜀道转饷艰远，先修栈道，再议增派。",
  yingtian: "江南漕运与工坊相济，先安坊民，再核转输。",
  guangzhou: "珠江商舶验货完税，严禁私役侵扰市肆。",
};

const projectLabels: Record<string, string> = {
  shuntian: "通惠漕闸",
  ningyuan: "营饷守备",
  yanan: "驿道粥厂",
  suzhou: "火耗清丈",
  yuegang: "海舶验引",
  xian: "关中转运",
  datong: "边堡草料",
  taiyuan: "山道转饷",
  denglai: "水师巡哨",
  kaifeng: "河堤仓廒",
  wuchang: "江汉粮道",
  hangzhou: "杭纺缓征",
  nanchang: "赣江米运",
  chengdu: "蜀道栈运",
  yingtian: "留都漕运",
  guangzhou: "珠江验税",
};
function tactileSound(kind: "clink" | "seal") {
  try {
    const Ctx = window.AudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = kind === "seal" ? 76 : 980;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + (kind === "seal" ? 0.18 : 0.09),
    );
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  } catch {
    /* headless/suspended audio is intentionally silent */
  }
}

function Atmosphere({
  act,
  overview,
  city = "yanan",
}: {
  act: Act;
  overview?: boolean;
  city?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let frame = 0;
    let stopped = false;
    const draw = (now: number) => {
      const box = canvas.getBoundingClientRect(),
        ratio = Math.min(devicePixelRatio, 2);
      if (
        canvas.width !== box.width * ratio ||
        canvas.height !== box.height * ratio
      ) {
        canvas.width = box.width * ratio;
        canvas.height = box.height * ratio;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, box.width, box.height);
      const t = now / 1000;
      if (overview) {
        ctx.fillStyle = "rgba(245,237,201,.13)";
        ctx.beginPath();
        ctx.arc(160 + Math.sin(t) * 8, 86, 130, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 18; i++) {
          const x = box.width * 0.11 + ((i * 67 + t * 11) % (box.width * 0.22));
          const y = box.height * (0.18 + (i % 5) * 0.018);
          ctx.fillStyle = "rgba(183,130,60,.25)";
          ctx.fillRect(x, y, 2, 1);
        }
        for (let i = 0; i < 15; i++) {
          const x = box.width * 0.79 + ((i * 29 + t * 9) % (box.width * 0.15));
          const y = box.height * (0.16 + (i % 4) * 0.012);
          ctx.fillStyle = "rgba(241,247,250,.48)";
          ctx.fillRect(x, y, 2, 2);
        }
        ctx.strokeStyle = "rgba(76,176,182,.36)";
        ctx.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(
            box.width * 0.69,
            box.height * 0.77,
            24 + i * 13 + Math.sin(t * 2) * 3,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }
      } else if (act === 1) {
        for (let i = 0; i < 30; i++) {
          ctx.fillStyle = "rgba(173,112,55,.26)";
          ctx.fillRect(
            (i * 83 + t * 14) % box.width,
            box.height * (0.18 + (i % 9) * 0.06),
            3,
            2,
          );
        }
      } else if (act === 2) {
        if (city === "yanan") {
          ctx.fillStyle = "rgba(255,255,255,.40)";
          for (let i = 0; i < 7; i++) {
            ctx.beginPath();
            ctx.arc(
              box.width * (0.15 + i * 0.018),
              box.height * (0.72 - (i % 3) * 0.035) - ((t * 9) % 24),
              10 + i,
              0,
              Math.PI * 2,
            );
            ctx.fill();
          }
        }
        ctx.strokeStyle = "rgba(73,163,190,.35)";
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.ellipse(
            box.width * 0.73,
            box.height * 0.73,
            24 + i * 9,
            4 + i,
            0,
            0,
            Math.PI * 2,
          );
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = "rgba(249,202,88,.15)";
        ctx.fillRect(0, 0, box.width, box.height);
        for (let i = 0; i < 9; i++) {
          ctx.fillStyle = "rgba(255,178,76,.30)";
          ctx.beginPath();
          ctx.arc(
            box.width * (0.28 + i * 0.045),
            box.height * 0.52,
            5 + Math.sin(t * 2 + i) * 2,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
      if (!stopped) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
    };
  }, [act, city, overview]);
  return <canvas className="ist-atmosphere" ref={ref} aria-hidden="true" />;
}

function snapshotFor(kernel: GovernanceKernel, region: RegionId) {
  return kernel.buildCourtKnownSnapshot(region);
}

export default function ImperialSandtableSample() {
  const shell = useRef<HTMLDivElement>(null);
  const kernelRef = useRef(new GovernanceKernel());
  const campaignRef = useRef(new SandtableCampaignEngine());
  const [scale, setScale] = useState(1);
  const [revision, setRevision] = useState(0);
  const [court, setCourt] = useState(false);
  const [detail, setDetail] = useState<CourtKnownSnapshot | null>(null);
  const [inDiorama, setDiorama] = useState(false);
  const [activeCity, setActiveCity] = useState("yanan");
  const [inspectAct, setInspectAct] = useState<Act | null>(null);
  const [selected, setSelected] = useState<Plea>(pleas[0]);
  const [ratio, setRatio] = useState(1);
  const [corrupt, setCorrupt] = useState(false);
  const [cofferOpen, setCofferOpen] = useState(false);
  const [notice, setNotice] = useState(
    "御案待阅：择奏、分银、钤印，方能起解。",
  );
  const [cityDrawer, setCityDrawer] = useState(false);
  const [sealed, setSealed] = useState(false);
  const [tiangongOpen, setTiangongOpen] = useState(false);
  const [goldFly, setGoldFly] = useState(0);
  const [speed, setSpeed] = useState<"paused" | "normal" | "fast">(() =>
    new URLSearchParams(location.search).get("autopause") === "1"
      ? "paused"
      : "normal",
  );
  useEffect(() => {
    const node = shell.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) =>
      setScale(
        Math.min(
          entry.contentRect.width / 1734,
          entry.contentRect.height / 780,
        ),
      ),
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const kernel = kernelRef.current;
  const campaign = campaignRef.current;
  const omen = campaign.getOmenWindow();
  const tech = campaign.getTechnology();
  const yanan = snapshotFor(kernel, "yanan");
  const active = kernel
    .getActiveOrders()
    .find((order) => order.regionId === "yanan");
  const actualAct: Act = yanan.stage2Unlocked
    ? 3
    : yanan.discrepancyPendingVerify || yanan.stage === 1 || active
      ? 2
      : 1;
  const act = inspectAct ?? actualAct;
  const macro = kernel.getImperialMacroSummary();
  const activeRecord =
    cityRecords.find((city) => city.cityId === activeCity) ?? cityRecords[0];
  const frontier = ["ningyuan", "datong", "denglai"].includes(activeCity);
  const summary: TopLeftSummary = {
    treasurySilver: Math.round(macro.taicangLiquidWan * 10000),
    taicangSilver: Math.round(macro.taicangLiquidWan * 10000),
    neitangSilver: Math.round(macro.neitangLiquidWan * 10000),
    netSeasonTax: campaign.getTopLeftSummary().netSeasonTax,
    courtStability: 72 - macro.neitangShirkingLevel * 3,
    imperialPrestige: 70,
    officialEfficiency: 100 - macro.neitangShirkingLevel * 3,
    transitLossRate: 2 + macro.neitangShirkingLevel,
    totalGrain: campaign.getTopLeftSummary().totalGrain,
    netSeasonGrainDelta: campaign.getTopLeftSummary().netSeasonGrainDelta,
    civilMoraleAvg: actualAct === 3 ? 69 : 64,
    borderDefenseAvg: campaign.getTopLeftSummary().borderDefenseAvg,
    lowestMoraleCities: [
      {
        cityId: "yanan",
        name: "延安府",
        province: "陕西布政司",
        metricLabel: "民心",
        score: actualAct === 1 ? 26 : 55,
        crisisTag: "大饥荒",
      },
      {
        cityId: "ningyuan",
        name: "宁远卫",
        province: "辽东/蓟辽边镇",
        metricLabel: "军心",
        score: 31,
        crisisTag: "欠饷三月",
      },
    ],
  };
  const resetScenario = (next: boolean) => {
    kernelRef.current = new GovernanceKernel(
      next ? "embezzlement_6000" : "normal_relief",
    );
    setCorrupt(next);
    setCofferOpen(false);
    setDiorama(false);
    setInspectAct(null);
    setNotice(
      next
        ? "已入贪墨克扣演练：押银抵陕后须核验三证。"
        : "已复清廉实拨：银车将依驿路直达。",
    );
    setRevision((value) => value + 1);
  };
  const refresh = () => setRevision((value) => value + 1);
  const enact = () => {
    const current = kernelRef.current;
    const snap = snapshotFor(current, selected.region);
    const result = current.enactPolicy(
      selected.region,
      selected.policy,
      ratio,
      snap.caseVersion,
    );
    setNotice(
      result.ok
        ? "皇帝行宝已钤。黄旗快马与银车出京。"
        : "此案暂不能颁行：请另择奏议或核对库银。",
    );
    if (result.ok) {
      tactileSound("seal");
      setSealed(true);
      window.setTimeout(() => setSealed(false), 160);
      setSpeed("normal");
    }
    refresh();
  };
  const advance = (days: number) => {
    kernelRef.current.advanceDays(days);
    campaign.advance(days);
    setNotice(
      days >= 30
        ? "旬日报至：延安实况已按入档回奏更新。"
        : "堂鼓既鸣，驿路推进。",
    );
    refresh();
  };
  const prepareOmen = () => {
    const result = campaign.prepareOmen();
    if (result.ok) {
      tactileSound("clink");
      setGoldFly((value) => value + 1);
      setNotice("湖广熟米已依驿路通籴延安仓；日晷开始计时，备旱不掉民心。");
    } else setNotice("此一季天时已经备办，请验算破劫。 ");
    refresh();
  };
  const resolveOmen = () => {
    const result = campaign.resolveOmenNow();
    if (result.ok) {
      tactileSound("seal");
      setGoldFly((value) => value + 1);
      setNotice(result.omen.triumphText);
    } else setNotice("先以两锭熟米抢抓天时，才可验算破劫。");
    refresh();
  };
  const upgradeTech = (track: TiangongTrack) => {
    const result = campaign.upgradeTechnology(track);
    if (result.ok) {
      tactileSound("clink");
      setGoldFly((value) => value + 1);
      setNotice("天工格物已升至第 " + result.tier + " 阶，国用即时改写。");
    } else setNotice("此线已臻三阶，待以城市扩产承接国势。");
    refresh();
  };
  const upgradeIndustry = () => {
    const result = campaign.upgradeIndustry(activeCity);
    if (result.ok) {
      tactileSound("clink");
      setGoldFly((value) => value + 1);
      setNotice("在办扩产已落地：本季税银与运力即时入账。");
    } else setNotice("此城扩产已至 Lv.2，工棚正昼夜运转。");
    refresh();
  };
  const verify = () => {
    const check = kernelRef.current.verifyDiscrepancyReport("yanan");
    if (check.ok) {
      kernelRef.current.executeAntiCorruptionClawback("yanan");
      setNotice("三证合勘，赃银已追还太仓；延安可再获实赈。");
      refresh();
    }
  };
  const togglePause = () =>
    setSpeed((value) => (value === "paused" ? "normal" : "paused"));
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (
        event.code !== "Space" ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      )
        return;
      event.preventDefault();
      togglePause();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (speed === "paused") return;
    const timer = window.setInterval(
      () => advance(1),
      speed === "fast" ? 600 : 1200,
    );
    return () => window.clearInterval(timer);
  }, [speed, revision]);
  void revision;
  return (
    <div className="ist-viewport" ref={shell}>
      <div
        className="ist-scaler"
        style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
      >
        <main
          className={"ist-stage " + (sealed ? "seal-thump " : "") + (tiangongOpen ? "tiangong-open" : "")}
          data-view={inDiorama ? "diorama" : "overview"}
        >
          <header className="ist-beam">
            <div>
              <b>觅山河</b>
              <span>崇祯元年 · {formatMingDate(kernel.currentDay)}</span>
            </div>
            <div className="ist-ledger">
              太仓 {macro.taicangLiquidWan.toFixed(1)}万两　内帑{" "}
              {macro.neitangLiquidWan.toFixed(1)}万两
            </div>
            <div className="ist-time-controls">
              <button
                data-hotzone="time-paused"
                aria-pressed={speed === "paused"}
                onClick={togglePause}
              >
                空格瞬停
              </button>
              <button
                data-hotzone="time-normal"
                aria-pressed={speed === "normal"}
                onClick={() => setSpeed("normal")}
              >
                1x常速
              </button>
              <button
                data-hotzone="time-fast"
                aria-pressed={speed === "fast"}
                onClick={() => setSpeed("fast")}
              >
                2x疾行
              </button>
            </div>
            <button
              data-hotzone="court-toggle"
              className="ist-court-toggle"
              onClick={() => setCourt((value) => !value)}
            >
              {court ? "俯瞰沙盘" : "廷议分银"}
            </button>
            <button
              data-hotzone="mode-toggle"
              className="ist-mode-toggle"
              onClick={() => resetScenario(!corrupt)}
            >
              {corrupt ? "贪墨克扣演练" : "清廉实拨"}
            </button>
          </header>
          <TopLeftEmperorBar
            summary={summary}
            onTreasury={() =>
              setNotice("太仓公库、内帑与各省岁入将于季末汇核。")
            }
            onStability={() => setNotice("朝廷稳定与沿途银损已列入廷议。")}
            onGrain={() => {
              setActiveCity("yanan");
              setDiorama(true);
            }}
            onUrgency={() => {
              setActiveCity("yanan");
              setDiorama(true);
            }}
          />
          <button
            data-hotzone="city-drawer"
            className="ist-city-drawer"
            onClick={() => setCityDrawer((value) => !value)}
          >
            两京十三省·16重镇
          </button>
          {cityDrawer && (
            <aside className="ist-city-list">
              {cityRecords.map((city) => (
                <button
                  key={city.cityId}
                  data-hotzone={"city-" + city.cityId}
                  onClick={() => {
                    setNotice(
                      `${city.name}｜${city.landmarkDesc}｜${city.weatherType}`,
                    );
                    setActiveCity(city.cityId);
                    setCityDrawer(false);
                    setDiorama(true);
                  }}
                >
                  {city.name}
                </button>
              ))}
            </aside>
          )}
          {!inDiorama ? (
            <section
              className={"ist-overview " + (court ? "is-court" : "")}
              aria-label="御案大明立体沙盘全景"
            >
              <img src={resolveAsset("/assets/art/sandtable/sandtable_overview_1734x780.jpg")} />
              <Atmosphere act={actualAct} overview />
              <div className="ist-vignette" />
              <div className="ist-sundial" aria-label={`延安备旱 ${omen.daysRemaining}日`}><span className="ist-sundial-badge">备旱 {omen.daysRemaining}日</span></div>
              <button data-hotzone="tiangong-trigger" className="ist-tiangong-trigger" onClick={() => setTiangongOpen(true)}><img src={resolveAsset("/assets/ui_tokens/token_luban_sinan.png")} /><span>天工格物<br /><small>四线</small></span></button>
              <section className="ist-omen-banner" aria-label="吉凶双生预警">
                <img src={resolveAsset("/assets/ui_tokens/token_omen_tally.png")} />
                <div><b>{omen.good}</b><small>武昌通籴实延安仓 · 仅2锭</small></div>
                <div className="ist-warning"><b>{omen.warning}</b><small>尚余 {omen.daysRemaining} 日</small></div>
                <button data-hotzone="omen-action" onClick={omen.prepared ? resolveOmen : prepareOmen}>{omen.prepared ? "验算破劫" : "抢抓天时备战"}</button>
                <button data-hotzone="omen-rotate" className="ist-omen-rotate" onClick={() => { campaign.rotateOmen(); setNotice("下一封双生风闻已展，需另择先手。"); refresh(); }}>换签</button>
              </section>
              {omen.triumph && <div className="ist-omen-triumph">{omen.triumphText}</div>}
              {goldFly > 0 && <div className="ist-flying-gold" aria-hidden="true">{Array.from({ length: 6 }, (_, index) => <img key={index} src={resolveAsset("/assets/ui_tokens/token_gold_ingot.png")} />)}</div>}
              {pins.map((pin) => (
                <button
                  key={pin.id}
                  data-hotzone={"pin-" + pin.id}
                  className={"ist-pin pin-" + pin.id}
                  onClick={() => {
                    setActiveCity(
                      coreCity[pin.id as keyof typeof coreCity] ?? "shuntian",
                    );
                    setDiorama(true);
                  }}
                >
                  <i />
                  {pin.label}
                  <small>
                    {pin.id === "yanan" && actualAct === 1 ? "饥·危" : pin.note}
                  </small>
                </button>
              ))}
              <button
                data-hotzone="zoom-yanan"
                className="ist-zoom"
                onClick={() => setDiorama(true)}
              >
                推近微距景箱
              </button>
              {court && (
                <>
                  <svg
                    className="ist-leaders"
                    viewBox="0 0 1734 780"
                    aria-hidden="true"
                  >
                    <path d="M 925 206 L 355 235" />
                    <path d="M 1197 206 L 1390 142" />
                    <path d="M 1470 206 L 1130 490" />
                  </svg>
                  <section className="ist-ministers">
                    {pleas.map((plea) => (
                      <button
                        key={plea.region}
                        data-hotzone={"plea-" + plea.region}
                        className={
                          "minister-card " +
                          (selected.region === plea.region ? "selected" : "")
                        }
                        onClick={() => {
                          setSelected(plea);
                          setNotice(
                            "已选「" + plea.title + "」，可定实拨比例。",
                          );
                        }}
                      >
                        <img src={resolveAsset("/assets/art/sandtable/") + plea.portrait} />
                        <span>
                          <b>{plea.title}</b>
                          {plea.request}
                        </span>
                      </button>
                    ))}
                  </section>
                  <section className="ist-allocation" aria-label="分银御案">
                    <div className="ist-ratios">
                      <button
                        data-hotzone="ratio-full"
                        onClick={() => {
                          tactileSound("clink");
                          setRatio(1);
                        }}
                        aria-pressed={ratio === 1}
                      >
                        足额重拨
                      </button>
                      <button
                        data-hotzone="ratio-half"
                        onClick={() => {
                          tactileSound("clink");
                          setRatio(0.5);
                        }}
                        aria-pressed={ratio === 0.5}
                      >
                        半数救急
                      </button>
                      <button
                        data-hotzone="ratio-reject"
                        onClick={() => {
                          setRatio(0);
                          setNotice("此奏驳回自筹，未动库银。");
                        }}
                        aria-pressed={ratio === 0}
                      >
                        驳回自筹
                      </button>
                    </div>
                    <div className="ist-ingots">
                      {Array.from(
                        {
                          length: ratio
                            ? Math.max(1, Math.round(ratio * 6))
                            : 0,
                        },
                        (_, i) => (
                          <img
                            key={i}
                            src={resolveAsset("/assets/ui_tokens/token_silver_sycee_50.png")}
                          />
                        ),
                      )}
                    </div>
                    <button
                      data-hotzone="coffer"
                      className={"ist-coffer " + (cofferOpen ? "open" : "")}
                      onClick={() => {
                        const result =
                          kernelRef.current.transferNeitangToTaicang(5000);
                        setCofferOpen(result.ok);
                        setNotice(
                          result.ok
                            ? "内帑五千两已转入太仓；威望与外臣推诿风险同增。"
                            : "内帑暂不可再动支。",
                        );
                        refresh();
                      }}
                    >
                      开锁动支内帑
                    </button>
                    <button
                      data-hotzone="seal"
                      className="ist-seal"
                      onClick={enact}
                    >
                      <img src={resolveAsset("/assets/ui_tokens/token_emperor_seal.png")} />
                    </button>
                  </section>
                </>
              )}
              {active && (
                <div className={"ist-convoy " + (corrupt ? "corrupt" : "")}>
                  黄旗快马　银车起解 {active.phaseLabel}
                </div>
              )}
              {detail && (
                <aside className="ist-slip">
                  <button
                    data-hotzone="close-slip"
                    onClick={() => setDetail(null)}
                  >
                    合卷
                  </button>
                  <b>{detail.cityTitle}</b>
                  <p>
                    {detail.vitalLamps[0]?.label}：{detail.vitalLamps[0]?.value}
                  </p>
                  <p>{detail.memorialLine1}</p>
                </aside>
              )}
            </section>
          ) : (
            <section className="ist-diorama" aria-label="城池微距立体景箱">
              <div className="ist-box">
                <img
                  src={
                    resolveAsset("/assets/dioramas/") +
                    activeCity +
                    "_" +
                    phaseName[act] +
                    ".jpg"
                  }
                  onError={(event) => {
                    event.currentTarget.src =
                      resolveAsset("/assets/dioramas/yanan_") + phaseName[act] + ".jpg";
                  }}
                />
                <Atmosphere act={act} city={activeCity} />
                <div className="ist-box-label diorama-wood-plaque">
                  {cityRecords.find((city) => city.cityId === activeCity)
                    ?.name ?? "延安府"}{" "}
                  · 第{act}幕<br />
                  <small className="ist-city-metrics">
                    本季税银 {(activeRecord.initialSeasonTax / 1000).toFixed(1)}
                    万 ｜ 存粮可支
                    {activeRecord.initialGrainDays}日 ｜{" "}
                    {frontier ? "军心" : "民心"} {activeRecord.initialMorale} ｜
                    {projectLabels[activeCity] ?? "地方工程"}
                  </small>
                </div>
                <div className="ist-city-tax-bonus">本季税银 +{campaign.getIndustryLevel(activeCity) * 1.8 || 0}.0万 · 扩产 Lv.{campaign.getIndustryLevel(activeCity)}</div>
                <div className={"ist-industry-aura level-" + campaign.getIndustryLevel(activeCity)} aria-hidden="true"><i /><i /><i /><span>{campaign.getIndustryLevel(activeCity) ? "在办扩产 · 金工流转" : "待开工"}</span></div>
                <button data-hotzone="industry-upgrade" className="ist-industry-upgrade" onClick={upgradeIndustry}><b>{industryCopy(activeCity)[0]}</b><small>投银 3锭 → {industryCopy(activeCity)[1]} · {campaign.getIndustryLevel(activeCity) ? "已扩产 Lv." + campaign.getIndustryLevel(activeCity) : "在办扩产"}</small></button>
                {act === 3 && (
                  <button data-hotzone="ruler" className="ist-ruler">
                    [营造志 ·{" "}
                    {activeCity === "ningyuan"
                      ? "西洋红夷大炮"
                      : activeCity === "suzhou"
                        ? "水转花楼机"
                        : activeCity === "yuegang"
                          ? "竹篾硬帆福船"
                          : activeCity === "shuntian"
                            ? "通惠漕闸"
                            : "龙尾水车"}
                    ]
                  </button>
                )}
              </div>
              <aside className="ist-folio">
                <button
                  data-hotzone="return-overview"
                  className="ist-return"
                  onClick={() => setDiorama(false)}
                >
                  返回御案
                </button>
                <h1>
                  {cityRecords.find((city) => city.cityId === activeCity)
                    ?.name ?? "延安府"}
                  急题
                </h1>
                <p>
                  {memorials[activeCity] ??
                    "地方急报已入京，请核仓粮、民心与驿路。"}
                </p>
                <p>
                  {memorialDetails[activeCity] ??
                    `${activeRecord.landmarkDesc}，请按季核实粮运与守备。`}
                </p>
                <div className="ist-live">
                  实况联动：
                  {actualAct === 1
                    ? "灾情未解"
                    : actualAct === 2
                      ? "银粮在途 / 回奏待核"
                      : "实赈归档"}
                </div>
                {yanan.discrepancyPendingVerify && (
                  <button
                    data-hotzone="verify"
                    className="ist-verify"
                    onClick={verify}
                  >
                    核验三证 → 严追赃银
                    <br />
                    <small>差额待核</small>
                  </button>
                )}
                <button
                  data-hotzone="micro-action"
                  className="ist-verify"
                  onClick={enact}
                >
                  半额急拨卡点续命
                  <br />
                  <small>足额重拨兴修</small>
                </button>
                <section className="ist-inspect">
                  <b>【样片检视】</b>
                  {([1, 2, 3] as Act[]).map((item) => (
                    <button
                      key={item}
                      data-hotzone={"act-" + item}
                      onClick={() => setInspectAct(item)}
                      aria-pressed={act === item}
                    >
                      {" "}
                      {item}幕 ·{" "}
                      {item === 1
                        ? "饥荒绝境"
                        : item === 2
                          ? "皇命抢救"
                          : "安居繁荣"}
                    </button>
                  ))}
                </section>
              </aside>
            </section>
          )}
          {tiangongOpen && (
            <section className="tiangong-drawer" aria-label="天工格物四线强国">
              <button data-hotzone="tiangong-close" className="tiangong-close" onClick={() => setTiangongOpen(false)}>合匣</button>
              <header><img src={resolveAsset("/assets/ui_tokens/token_luban_sinan.png")} /><span>天工格物 · 四线强国<small>每阶投银一锭，即时改写国势</small></span></header>
              <div className="tiangong-lines">{tiangongLines.map((line) => <article key={line.track} className={tech[line.track] ? "is-upgraded" : ""}><img src={resolveAsset("/assets/ui_tokens/") + line.token} /><div><b>【{line.title}】</b><small>{line.steward}</small><em>{line.tiers.slice(0, tech[line.track] || 1).join(" → ")}</em></div><button data-hotzone={'tiangong-' + line.track} onClick={() => upgradeTech(line.track)}>升至 {tech[line.track] + 1} 阶<br /><small>现 Lv.{tech[line.track]} / 3</small></button></article>)}</div>
            </section>
          )}
          <footer className="ist-status" role="status">
            {notice}
          </footer>
        </main>
      </div>
    </div>
  );
}
