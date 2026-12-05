import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const protectedAssets = {
  'docs/target/ART-STYLE-SUZHOU_R2_1734x780.png': 'bfef6dc914afe025bd5938c757397c7f696075c14a50b9a331b483102c1a5287',
  'docs/target/ART-STYLE-SUZHOU_R2_867x390.png': 'a7736548881a6b113fc3d5e3aed677c9c0f5c91de5d635fa2a3e1f56fcca4ab2',
  'public/assets/art/yanan/yanan_r2_handscroll_scene.png': 'e95989b7bb8f12692ca456d5368fee3a53efccc67beb5764bdbc15005c15a5a0',
  'public/assets/art/yanan/yanan_r2_relief_scene.png': 'd971eb2e3d4afcc37e7f07bc4382f184d2dd110c29e1821e21989b2e8b277d17',
};
for (const [path, expected] of Object.entries(protectedAssets)) {
  const bytes = readFileSync(new URL('../' + path, import.meta.url));
  const actual = createHash('sha256').update(bytes).digest('hex');
  if (actual !== expected) throw new Error('R2 原件校验失败：' + path + '。请恢复已验收图，图层修改写在渲染侧。');
}
console.log('R2 苏州母版与延安今昔原图 SHA-256 检查通过');

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const allowed = [
  '#EFE6D5', '#1F1D1A', '#4A453E', '#7A7267', '#181310',
  '#8C6D3F', '#3B5260', '#B88B4A', '#B83227',
];
const palette = read('VISUAL_PALETTE.css').match(/#[\da-f]+/gi)?.map(hex => hex.toUpperCase()) ?? [];
if (palette.join() !== allowed.join()) throw new Error('VISUAL_PALETTE.css 与锁定色卡不符');

const client = 'src/canvas/SuzhouR2Sample.tsx';
const css = read('src/canvas/suzhouR2Sample.css');
const source = ts.createSourceFile(client, read(client), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const permitted = new Set(['main', 'div', 'p', 'span', 'button', 'section', 'h1', 'h2', 'strong', 'br']);
function inspect(node) {
  if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && !permitted.has(node.tagName.getText(source))) {
    throw new Error('苏州样片出现非许可 UI：' + node.tagName.getText(source));
  }
  if (ts.isJsxText(node) && Array.from(node.getText(source).trim()).length > 19) {
    throw new Error('苏州样片一行文案超过 19 字：' + node.getText(source).trim());
  }
  ts.forEachChild(node, inspect);
}
inspect(source);
if (/#[\da-f]{3,8}\b/i.test(css + source.text)) throw new Error('苏州样片应通过色卡变量引用色值');
if (/(?:border-radius|box-shadow|backdrop-filter)\s*:|overflow(?:-x|-y)?\s*:\s*(?:auto|scroll)|display\s*:\s*(?:flex|grid)|drop-shadow\s*\(/i.test(css)) {
  throw new Error('苏州样片出现禁用的样式或布局');
}
console.log('苏州 R2 色卡、组件、文案和布局源码检查通过');
