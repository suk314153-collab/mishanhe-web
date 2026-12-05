import { createRoot } from 'react-dom/client';
import App from './App';
import AtlasCourt from './court/AtlasCourt';
import YananSample from './court/YananSample';
import GameShell from './scenes/GameShell';
import ImperialSandtableSample from './scenes/SandtableApp';
import WarZoneMap from './scenes/WarZoneMap';
import './styles/imperial.css';

const root=document.getElementById('root');
if (!root) throw new Error('缺少舞台挂载点 root');
const params = new URLSearchParams(window.location.search);
const previousPresentation = params.get('view') === 'folio' || params.get('sample') === 'suzhou-r2';
// 默认入口：开局标题页 → 战区大地图（2026-12-03 用户定）。原默认的 AtlasCourt 改到 ?view=court。
createRoot(root).render(params.get('view') === 'map'
  ? <WarZoneMap/>
  : params.get('view') === 'court' ? <AtlasCourt/>
  : params.get('sample') === 'yanan-jade'
  ? <YananSample/>
  : params.get('sample') === 'sandtable' ? <ImperialSandtableSample/>
  : previousPresentation ? <App/> : <GameShell/>);
