// Source-level checks of the reasoning UI (React Native cannot render under plain Node):
// the JSX compiles with Babel's React preset, only design-system components are used, no
// colour is hard-coded, every interactive element is labelled, and the solution is never
// requested from the engine.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const babel = require('@babel/core');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
for (const name of ['FreeAnswerInput.js', 'StepsChecker.js']) {
  const src = readFileSync(new URL('./' + name, import.meta.url), 'utf8');
  const out = babel.transformSync(src, { filename: name, presets: [require.resolve('@babel/preset-react')], babelrc: false, configFile: false });
  ok(out && out.code.length > 0, name + ' compiles');
  ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|'(?:white|black|red|green|blue|transparent)'/.test(src), name + ': no hard-coded colour');
  const rn = /import\s*\{([^}]*)\}\s*from\s*'react-native'/.exec(src)[1].split(',').map(s => s.trim()).filter(Boolean).sort();
  ok(JSON.stringify(rn) === JSON.stringify(['TextInput', 'View']), name + ': only TextInput (and View for layout) from react-native');
  ok(/from '\.\.\/design\/components'/.test(src), name + ': design-system components');
  ok(!/<Pressable|<Text\b/.test(src), name + ': no raw Pressable/Text');
  const inputs = src.split('<TextInput').slice(1).map(c => c.slice(0, c.indexOf('/>')));
  ok(inputs.length > 0 && inputs.every(c => /accessibilityLabel=/.test(c)), name + ': every text input is labelled');
  ok((src.match(/<Button\b/g) || []).length === (src.match(/<Button\b[^>]*title=/g) || []).length, name + ': every button has a visible title');
  ok(/announce\(/.test(src) && /haptic\(/.test(src), name + ': screen-reader announcement and haptics');
  ok(!/revealSolution:\s*true/.test(src) && !/\.solution\b/.test(src), name + ': never reveals the solution');
}
const steps = readFileSync(new URL('./StepsChecker.js', import.meta.url), 'utf8');
ok(/ok: \['✓', 'juste'\]/.test(steps) && /error: \['!', 'erreur'\]/.test(steps) && /unreadable: \['\?', 'illisible'\]/.test(steps), 'icon AND text for each status');
const fa = readFileSync(new URL('./FreeAnswerInput.js', import.meta.url), 'utf8');
for (const k of ['x', '²', '³', '^', '−', '/', '(', ')', '=']) ok(fa.includes(`['${k}', '${k}'`), 'quick key ' + k);
ok(/Je lis : /.test(fa), 'interpretation preview before validation');
console.log(`${n} reasoning UI source checks passed (JSX compiled with @babel/preset-react)`);
