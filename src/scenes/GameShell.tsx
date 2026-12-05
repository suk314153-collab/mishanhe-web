import { useState } from 'react';
import TitleScreen from './TitleScreen';
import WarZoneMap from './WarZoneMap';
import { clearCampaignSave, hasCampaignSave, loadCampaignSave, restoreCampaign } from './campaign/campaignSave';
import { hasSeenPrologue, OpeningPrologue } from '../ui/OpeningPrologue';

/** 游戏外壳：先进标题页，「启卷治世」后淡入战区大地图 */
export default function GameShell() {
  const [screen, setScreen] = useState<'title' | 'prologue' | 'map'>('title');
  const [enterCourt, setEnterCourt] = useState(false);
  const [save, setSave] = useState(loadCampaignSave());
  const [campaignKey, setCampaignKey] = useState(0);
  return screen === 'title'
    ? <TitleScreen hasSave={hasCampaignSave()} onStart={() => { setSave(null); setCampaignKey(k => k + 1); setScreen(new URLSearchParams(window.location.search).has('skipPrologue') || hasSeenPrologue() ? 'map' : 'prologue'); }} onContinue={() => { const candidate = loadCampaignSave(); try { if (candidate) restoreCampaign(candidate); setSave(candidate); } catch { clearCampaignSave(); setSave(null); } setCampaignKey(k => k + 1); setScreen('map'); }} />
    : screen === 'prologue'
      ? <OpeningPrologue onDone={() => { setEnterCourt(true); setScreen('map'); }} />
      : <WarZoneMap key={campaignKey} initialSave={save} startInCourt={enterCourt} onRestart={() => { clearCampaignSave(); setSave(null); setCampaignKey(k => k + 1); }} onExitToTitle={() => { setSave(loadCampaignSave()); setScreen('title'); }} />;
}
