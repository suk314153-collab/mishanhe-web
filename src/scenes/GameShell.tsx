import { useState } from 'react';
import type { PrologueChoices } from '../engine/dramaticArcs';
import { OpeningPrologue } from '../ui/OpeningPrologue';
import { clearCampaignSave, hasCampaignSave, loadCampaignSave, restoreCampaign } from './campaign/campaignSave';
import TitleScreen from './TitleScreen';
import WarZoneMap from './WarZoneMap';

/** 游戏外壳：先进标题页，「启卷治世」进入乾清宫深夜险境互动序章（支持右上角一键径入大殿），随后升座奉天殿 */
export default function GameShell() {
  const [screen, setScreen] = useState<'title' | 'prologue' | 'map'>('title');
  const [enterCourt, setEnterCourt] = useState(false);
  const [prologueChoices, setPrologueChoices] = useState<PrologueChoices | undefined>(undefined);
  const [save, setSave] = useState(loadCampaignSave());
  const [campaignKey, setCampaignKey] = useState(0);

  return screen === 'title' ? (
    <TitleScreen
      hasSave={hasCampaignSave()}
      onStart={() => {
        setSave(null);
        setPrologueChoices(undefined);
        setCampaignKey(k => k + 1);
        const skipByUrl = new URLSearchParams(window.location.search).has('skipPrologue');
        if (skipByUrl) {
          setEnterCourt(false);
          setScreen('map');
        } else {
          setEnterCourt(true);
          setScreen('prologue');
        }
      }}
      onContinue={() => {
        const candidate = loadCampaignSave();
        try {
          if (candidate) restoreCampaign(candidate);
          setSave(candidate);
        } catch {
          clearCampaignSave();
          setSave(null);
        }
        setPrologueChoices(undefined);
        setEnterCourt(false);
        setCampaignKey(k => k + 1);
        setScreen('map');
      }}
    />
  ) : screen === 'prologue' ? (
    <OpeningPrologue
      onDone={(skipped, choices) => {
        setPrologueChoices(skipped ? undefined : choices);
        setEnterCourt(true);
        setScreen('map');
      }}
    />
  ) : (
    <WarZoneMap
      key={campaignKey}
      initialSave={save}
      startInCourt={enterCourt}
      prologueChoices={prologueChoices}
      onRestart={() => {
        clearCampaignSave();
        setSave(null);
        setPrologueChoices(undefined);
        setEnterCourt(true);
        setCampaignKey(k => k + 1);
        setScreen('prologue');
      }}
      onExitToTitle={() => {
        setSave(loadCampaignSave());
        setScreen('title');
      }}
    />
  );
}
