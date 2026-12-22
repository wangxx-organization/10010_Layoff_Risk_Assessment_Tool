// 裁员风险评估仪 · 计分与数据适配自测（只读，不写任何文件）
// 用法：node "04_用户端/_selftest.mjs"
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const scoring = require('./app/scoring.js');
const adapter = require('./app/adapter.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '05_示例数据', 'seed.json'), 'utf8'));
const demoJs = fs.readFileSync(path.join(__dirname, 'app', 'demo-data.js'), 'utf8');

let pass = 0;
const fails = [];
function check(name, cond) {
  if (cond) pass += 1;
  else fails.push(name);
}
function eq(name, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) console.error('  mismatch:', name, 'actual=', JSON.stringify(actual), 'expected=', JSON.stringify(expected));
  check(name, ok);
}

// 1) demo-data.js 与 seed.json 同源
check('demo-data 由 seed 生成', demoJs.includes('window.RISK_DEMO_DATA = ') && demoJs.includes('"internet"'));
check('adapter.init(seed)', adapter.init(data) === true);
eq('validateData 无错误', scoring.validateData(data), []);

// 2) 12 题结构 4/6/2
const byFactor = { cycle: 0, ai: 0, protect: 0 };
data.questions.forEach((q) => { byFactor[q.factor] += 1; });
eq('题目因子分布 4/6/2', byFactor, { cycle: 4, ai: 6, protect: 2 });
eq('questions 数', data.questions.length, 12);
check('每题 5 选项 0..4', data.questions.every((q) => q.options.map((o) => o.score).join(',') === '0,1,2,3,4'));

// 3) 必答校验
eq('validateAnswers 全空 → 12 个缺失', scoring.validateAnswers(data, {}).length, 12);
const sc = data.scenarios;
eq('typical 无缺失', scoring.validateAnswers(data, sc.typical.answers), []);
const bad = Object.assign({}, sc.typical.answers, { ai3: 5 });
eq('越界选项视作缺失', scoring.validateAnswers(data, bad), ['ai3']);

// 4) 典型用户（互联网运营）
const typical = scoring.computeScores(data, sc.typical.answers);
eq('typical C', typical.C, 56);
eq('typical A', typical.A, 75);
eq('typical P', typical.P, 63);
eq('typical T', typical.T, 66);
eq('typical band', [typical.bandKey, typical.bandName], ['high', '偏高']);
eq('typical dominance', typical.domKey, 'ai');
eq('typical actions 3 条', typical.actions.length, 3);
check('typical 第 3 条来自筹码建议', typical.actions[2] === data.rules.actions.protectHigh || typical.actions[2] === data.rules.actions.protectMid || typical.actions[2] === data.rules.actions.protectLow);
eq('typical protectText=mid', typical.protectText, data.ui.protectMid);

// 5) 极端低
const low = scoring.computeScores(data, sc.extremeLow.answers);
eq('low C/A/P', [low.C, low.A, low.P], [0, 0, 0]);
eq('low T 钳制到 5', low.T, 5);
eq('low band', low.bandKey, 'low');
eq('low dominance', low.domKey, 'balanced');
eq('low protectText', low.protectText, data.ui.protectLow);
eq('low actions = balanced 2 + protectLow', low.actions.length, 3);
check('low 含 protectLow 动作', low.actions[2] === data.rules.actions.protectLow);

// 6) 极端高
const high = scoring.computeScores(data, sc.extremeHigh.answers);
eq('high C/A/P', [high.C, high.A, high.P], [100, 100, 100]);
eq('high T 钳制到 95', high.T, 95);
eq('high band', high.bandKey, 'top');
eq('high dominance', high.domKey, 'both');
eq('high protectText', high.protectText, data.ui.protectHigh);
check('high 含 protectHigh 动作', high.actions[2] === data.rules.actions.protectHigh);

// 7) 分档边界
eq('band 34', scoring.bandFor(data.rules, 34).key, 'low');
eq('band 35', scoring.bandFor(data.rules, 35).key, 'mid');
eq('band 54', scoring.bandFor(data.rules, 54).key, 'mid');
eq('band 55', scoring.bandFor(data.rules, 55).key, 'high');
eq('band 74', scoring.bandFor(data.rules, 74).key, 'high');
eq('band 75', scoring.bandFor(data.rules, 75).key, 'top');

// 8) 主导因子
eq('dom cycle', scoring.dominanceKey(60, 50, 70), 'cycle');
eq('dom ai', scoring.dominanceKey(50, 60, 70), 'ai');
eq('dom both', scoring.dominanceKey(56, 55, 60), 'both');
eq('dom balanced(低总档)', scoring.dominanceKey(56, 55, 50), 'balanced');
eq('dom balanced(差值<10 但 T<55)', scoring.dominanceKey(52, 48, 54), 'balanced');
eq('dom 差值恰 9 T=55 → both', scoring.dominanceKey(55, 64, 55), 'both');

// 9) 总分公式与钳制
const t1 = scoring.computeFromScores(data, 56, 75, 63);
eq('总分 = round(0.45C+0.55A)', t1.T, Math.round(0.45 * 56 + 0.55 * 75));
eq('钳制上限', scoring.computeFromScores(data, 100, 100, 50).T, 95);
eq('钳制下限', scoring.computeFromScores(data, 0, 0, 50).T, 5);
eq('非法答案 → null', scoring.computeScores(data, {}), null);

// 10) 分享参数往返
const q = adapter.buildShareQuery(56, 75, 63, 'internet');
eq('分享 query 往返', adapter.parseShareParams('?' + q), { C: 56, A: 75, P: 63, industryCode: 'internet' });
eq('r≠1 拒收', adapter.parseShareParams('?c=56&a=75&p=63&i=internet&r=0'), null);
eq('缺字段拒收', adapter.parseShareParams('?r=1&c=56&a=75'), null);
eq('越界拒收', adapter.parseShareParams('?r=1&c=156&a=75&p=63&i=internet'), null);
eq('未知行业拒收', adapter.parseShareParams('?r=1&c=56&a=75&p=63&i=xxx'), null);
eq('非法字符拒收', adapter.parseShareParams('?r=1&c=5a&a=75&p=63&i=internet'), null);
eq('行业回退 other', adapter.getIndustry('nope').code, 'other');
eq('基线值：互联网 62/58', [adapter.getIndustry('internet').baseCycle, adapter.getIndustry('internet').baseAi], [62, 58]);
eq('分享分重建与本人结果一致', (({ C, A, P, T, bandKey, domKey }) => ({ C, A, P, T, bandKey, domKey }))(scoring.computeFromScores(data, 56, 75, 63)), (({ C, A, P, T, bandKey, domKey }) => ({ C, A, P, T, bandKey, domKey }))(typical));

console.log('PASS ' + pass + ' / ' + (pass + fails.length));
if (fails.length) {
  console.error('FAILED:');
  fails.forEach((f) => console.error('  - ' + f));
  process.exit(1);
}
