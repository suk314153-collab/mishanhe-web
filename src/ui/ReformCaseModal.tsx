import { resolveAsset } from "../resolveAsset";
import type { ReformId, ReformState } from '../engine/imperialCabinet';
import './reformCaseModal.css';
const CASES: Record<ReformId, { title: string; image: string; prep: string; verdict: string; relapse: string; days: number }> = {
  camp_audit: { title: '京营核饷案', image: resolveAsset("/assets/event_camp_audit.jpg"), prep: '核验灶册、清点名册，并预留八万两安饷。', verdict: '看图核营，裁空额、立实饷。', relapse: '半饷久行，旧额会借名复生。', days: 110 },
  land_hidden: { title: '江南隐田案', image: resolveAsset("/assets/event_land_hidden.jpg"), prep: '钱徐氏田册与巡按覆核须两相印证。', verdict: '丈量隐田，先安小户，再核豪右。', relapse: '清流独大时，地方阻挠会卷土重来。', days: 120 },
  smuggle_pass: { title: '月港私引案', image: resolveAsset("/assets/event_smuggle_pass.jpg"), prep: '缇骑拿获私枭，再验盐引与船引。', verdict: '明定官引，舟师护航，断私贩财路。', relapse: '海上风紧，私枭常借旧路复燃。', days: 90 },
  court_clash: { title: '朝局文武案', image: resolveAsset("/assets/event_court_clash.jpg"), prep: '文武席次与两道密折，须同时到案。', verdict: '当廷听断，先定军政边界。', relapse: '偏听一端，朝争会转为掣肘。', days: 90 },
};
export function ReformCaseModal({ reform, onClose, onStart }: { reform: ReformId; state?: ReformState; onClose: () => void; onStart: (id: ReformId) => void }) {
  const c = CASES[reform]; const days = 0; const percent = Math.min(100, Math.round(days / c.days * 100));
  return <aside className="reform-case" role="dialog" aria-modal="true" aria-label={c.title} onPointerDown={event => event.stopPropagation()}><div className="reform-scroll"><button type="button" onClick={onClose}>合卷</button><small>前置条件筹备核验</small><h2>{c.title}</h2><div className="reform-scene"><img src={c.image} alt="" onError={event => { event.currentTarget.style.display = 'none'; }} /><span>水墨断案图 · 卷轴待展</span></div><p><b>筹备：</b>{c.prep}</p><p><b>看图断案裁决：</b>{c.verdict}</p><div className="reform-progress"><i style={{ width: `${percent}%` }} /><span>逐旬显效　{days} / {c.days} 日</span></div><em>复发提醒：{c.relapse}</em><button className="reform-start" type="button" onClick={() => onStart(reform)}>发起筹备</button></div></aside>;
}
