// 裁员风险评估仪 · 用户端交互 QA（Playwright；需要本地服务 http://127.0.0.1:5173 已启动）
// 用法：node "04_用户端/_qa_screens.mjs"
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(path.join(process.env.PLAYWRIGHT_MODULES || path.join(require('node:os').homedir(), 'AppData/Roaming/npm/node_modules'), 'noop.js'));
const { chromium } = require('playwright-chromium');

const BASE = 'http://127.0.0.1:5173';
const SHOTS = path.join(__dirname, 'shots');
const SAMPLES = path.join(__dirname, '..', '03_设计计划', '样张');
fs.mkdirSync(SHOTS, { recursive: true });
const SAMPLES_EXISTS = fs.existsSync(SAMPLES); // 工程内样张目录存在时才同步，公开仓库里不新建目录

const ORDER = ['cy1', 'cy2', 'cy3', 'cy4', 'ai1', 'ai2', 'ai3', 'ai4', 'ai5', 'ai6', 'pr1', 'pr2'];
const TYPICAL = { cy1: 3, cy2: 2, cy3: 2, cy4: 2, ai1: 3, ai2: 3, ai3: 4, ai4: 2, ai5: 3, ai6: 3, pr1: 2, pr2: 3 };

let pass = 0;
const fails = [];
function check(name, cond, extra) {
  if (cond) pass += 1;
  else {
    fails.push(name + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : ''));
    console.error('FAIL: ' + name + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : ''));
  }
}

function watch(page, bucket) {
  page.on('pageerror', (e) => bucket.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') bucket.push('console.error: ' + m.text()); });
  page.on('requestfailed', (r) => bucket.push('requestfailed: ' + r.url()));
  page.on('response', (r) => { if (r.status() >= 400) bucket.push('http ' + r.status() + ' ' + r.url()); });
}

async function noOverflow(page, label) {
  const d = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth
  }));
  check('无横向溢出 · ' + label, d.sw <= d.iw + 1, d);
}

async function shot(page, name, fullPage) {
  await page.waitForTimeout(650);
  const file = path.join(SHOTS, name);
  await page.screenshot({ path: file, fullPage: !!fullPage });
  return file;
}

async function readClipboard(page) {
  try {
    return await page.evaluate(() => navigator.clipboard.readText());
  } catch (e) {
    return '__ERR__' + e.message;
  }
}

const browser = await chromium.launch({ headless: true });
const errs = [];
let shareQuery = 'c=56&a=75&p=63&i=internet&r=1';

try {
  /* ============ C1 手机 390 主路径 ============ */
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    locale: 'zh-CN'
  });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  const page = await ctx.newPage();
  watch(page, errs);

  await page.goto(BASE + '/index.html?slow=1200', { waitUntil: 'load' });
  await page.waitForSelector('#startBtn');
  check('标题', (await page.title()) === '裁员风险评估仪');
  check('封面 H1', (await page.locator('.cover h1').textContent()) === '裁员风险评估仪');
  check('封面主视觉环 12 段', (await page.locator('.hero-art svg path').count()) === 12);
  check('封面环心题数', (await page.locator('.dial-center .dial-num').textContent()) === '12');
  check('封面三处因子标注', (await page.locator('.hero-art .dial-callout').count()) === 3);
  check('封面三行预览', (await page.locator('.preview-row').count()) === 3);
  check('页脚演示声明', (await page.locator('#demoLine').textContent()) === '演示数据，仅作功能展示');
  check('清除按钮初始隐藏', await page.locator('#clearBtn').isHidden());
  await noOverflow(page, '封面 390');
  await shot(page, '01_封面_390.png');
  if (SAMPLES_EXISTS) fs.copyFileSync(path.join(SHOTS, '01_封面_390.png'), path.join(SAMPLES, 'S-01_封面_390.png'));

  // 行业 + 岗位
  await page.click('#startBtn');
  await page.waitForSelector('#profileNext');
  await page.locator('.ind', { hasText: '互联网' }).click();
  check('行业选中态', (await page.locator('.ind[aria-pressed="true"]').count()) === 1);
  const roleInput = page.locator('#roleInput');
  await roleInput.fill('运营专员');
  check('岗位写入', (await roleInput.inputValue()) === '运营专员');
  await noOverflow(page, '行业岗位 390');
  await shot(page, '02_行业岗位_390.png');

  // 答题：未选提示
  await page.click('#profileNext');
  await page.waitForSelector('#nextBtn');
  check('题号 1/12', (await page.locator('.quiz-count').textContent()) === '第 1 / 12 题');
  check('分段进度条 12 段', (await page.locator('.progress-track .seg').count()) === 12);
  check('首题卡片标行业因子', (await page.locator('.question-card.f-cycle').count()) === 1);
  check('首题当前段高亮', (await page.locator('.progress-track .seg').nth(0).evaluate((n) => n.classList.contains('cur') && n.classList.contains('cycle'))));
  await page.click('#nextBtn');
  await page.waitForFunction(() => document.getElementById('qErr') && document.getElementById('qErr').textContent.length > 0);
  check('未选提示文案', (await page.locator('#qErr').textContent()) === '请先选一个最接近的选项');
  await shot(page, '03_答题_未选提示_390.png');

  // 逐题作答（典型用户答案）
  for (let i = 0; i < ORDER.length; i++) {
    const idx = TYPICAL[ORDER[i]];
    if (i > 0) await page.waitForSelector('.opt');
    await page.locator('.opt').nth(idx).click();
    check('选中态 · ' + ORDER[i], (await page.locator('.opt').nth(idx).getAttribute('aria-checked')) === 'true');
    check('进度第 ' + (i + 1) + ' 段已点亮', await page.locator('.progress-track .seg').nth(i).evaluate((n) => n.classList.contains('on')));
    if (i === 2) await shot(page, '03b_答题_已选_390.png');
    await page.click('#nextBtn');
    if (i < ORDER.length - 1) {
      const want = '第 ' + (i + 2) + ' / 12 题';
      await page.waitForFunction((w) => {
        const n = document.querySelector('.quiz-count');
        return n && n.textContent === w;
      }, want);
    }
  }
  await page.waitForSelector('.state-card .loading-title');
  await shot(page, '04_计算中_390.png');
  await page.waitForSelector('.report', { timeout: 5000 });
  await page.waitForTimeout(700);

  check('总分 66', (await page.locator('.score-num').textContent()) === '66');
  check('档位 偏高', (await page.locator('.band-chip').textContent()) === '偏高');
  check('总分色调随档', (await page.locator('.score-num.tone-high').count()) === 1);
  check('四档刻度条 4 区', (await page.locator('.score-scale .scale-zone').count()) === 4);
  check('刻度区合计 100%', (await page.locator('.score-scale .scale-zone').evaluateAll((ns) => Math.round(ns.reduce((s, n) => s + parseFloat(n.style.width), 0)))) === 100);
  check('刻度指针落在 66%', (await page.locator('.scale-marker').evaluate((n) => n.style.left)) === '66%');
  check('身份行', (await page.locator('.role-line').textContent()) === '互联网 · 运营专员');
  check('读数卡包住三张因子卡', (await page.locator('.readings .factor-card').count()) === 3);
  check('因子进度条展开到位', (await page.locator('.factor-fill.cycle').evaluate((n) => n.style.width)) === '56%');
  check('3 条动作', (await page.locator('.action-list li').count()) === 3);
  check('基线行含参考基线', (await page.locator('.baseline').textContent()).includes('参考基线'));
  check('免责声明存在', (await page.locator('.disclaimer').textContent()).includes('不构成职业或法律建议'));
  await noOverflow(page, '报告 390');
  await shot(page, '05_报告首屏_390.png');
  await shot(page, '05_报告全文_390.png', true);
  if (SAMPLES_EXISTS) fs.copyFileSync(path.join(SHOTS, '05_报告首屏_390.png'), path.join(SAMPLES, 'S-04_报告_390.png'));

  // 算法说明展开
  await page.locator('details.how summary').click();
  check('算法说明展开', await page.locator('details.how').evaluate((n) => n.open));
  await page.locator('details.how').scrollIntoViewIfNeeded();
  await shot(page, '06_算法说明_390.png');

  // 复制文本
  await page.click('#copyTextBtn');
  await page.waitForSelector('#toast.show');
  check('复制提示', (await page.locator('#toast').textContent()) === '已复制');
  const clipText = await page.evaluate(() => navigator.clipboard.readText());
  check('复制文本含总分', clipText.includes('总分 66/100') && clipText.includes('偏高'), clipText.slice(0, 80));
  check('复制文本含行业分', clipText.includes('行业周期 56') && clipText.includes('AI 替代率 75'));
  check('复制文本含链接', clipText.includes('?c=56&a=75&p=63&i=internet&r=1'));
  const m = clipText.match(/\?([a-z0-9=&]+)/i);
  if (m) shareQuery = m[1];

  // 复制链接
  await page.click('#copyLinkBtn');
  await page.waitForTimeout(120);
  const clipLink = await page.evaluate(() => navigator.clipboard.readText());
  check('复制链接内容', clipLink === BASE + '/index.html?' + shareQuery, clipLink);

  // 结果卡（先钩住 fillText 记录实际绘制文字）
  await page.waitForFunction(() => document.getElementById('toast').hidden, null, { timeout: 3000 });
  await page.evaluate(() => {
    window.__drawn = [];
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text) {
      window.__drawn.push(String(text));
      return orig.apply(this, arguments);
    };
  });
  await page.click('#saveCardBtn');
  await page.waitForSelector('#modal:not([hidden])');
  const cardInfo = await page.evaluate(() => {
    const c = document.getElementById('cardCanvas');
    const a = document.getElementById('cardSave');
    return {
      w: c.width, h: c.height,
      href: a.getAttribute('href') || '',
      download: a.getAttribute('download') || '',
      label: a.textContent
    };
  });
  check('画布 1080x1350', cardInfo.w === 1080 && cardInfo.h === 1350);
  check('导出 PNG', cardInfo.href.startsWith('data:image/png') && cardInfo.href.length > 20000, cardInfo.href.length);
  check('下载文件名', cardInfo.download === '裁员风险评估仪_结果卡_66.png', cardInfo.download);
  check('保存按钮文案', cardInfo.label === '保存为图片');
  const drawn = await page.evaluate(() => window.__drawn || []);
  check('结果卡绘制了总分/演示标注/两因子', drawn.includes('66') && drawn.includes('行业周期') && drawn.includes('AI 替代率') && drawn.some((t) => t.includes('演示数据')), drawn);
  check('结果卡不绘制岗位名', drawn.length > 10 && !drawn.some((t) => t.includes('运营专员')), drawn);
  const dataUrl = await page.evaluate(() => document.getElementById('cardCanvas').toDataURL('image/png'));
  fs.writeFileSync(path.join(SHOTS, '08_结果卡_1080.png'), Buffer.from(dataUrl.split(',')[1], 'base64'));
  await shot(page, '07_结果卡预览_390.png');
  await page.keyboard.press('Escape');
  check('Esc 关闭弹层', await page.locator('#modal').isHidden());

  // 刷新恢复草稿 → 再进直接出报告
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#startBtn');
  check('刷新后清除按钮可见', await page.locator('#clearBtn').isVisible());
  await page.click('#startBtn');
  await page.waitForSelector('.report', { timeout: 5000 });
  check('刷新后复算总分 66', (await page.locator('.score-num').textContent()) === '66');

  // 回封面 + 清除本地记录
  await page.click('#brandBtn');
  await page.waitForSelector('#startBtn');
  await page.click('#clearBtn');
  await page.waitForSelector('#toast.show');
  check('清除提示', (await page.locator('#toast').textContent()) === '已清除本地记录');
  check('localStorage 已清空', (await page.evaluate(() => localStorage.getItem('risk10010_state_v1'))) === null);
  check('清除后按钮隐藏', await page.locator('#clearBtn').isHidden());

  // 岗位 16 字截断
  await page.click('#startBtn');
  await page.waitForSelector('#roleInput');
  await page.locator('#roleInput').fill('一二三四五六七八九十一二三四五六七八');
  check('岗位截断 16 字', (await page.locator('#roleInput').inputValue()).length === 16);
  const special = '<img src=x onerror=1>😀';
  await page.locator('#roleInput').fill(special);
  check('特殊字符纯文本保存', (await page.locator('#roleInput').inputValue()) === special.slice(0, 16), await page.locator('#roleInput').inputValue());
  await page.locator('#roleInput').fill('');
  await page.click('#profileNext');
  await page.waitForSelector('#nextBtn');
  await page.click('#prevBtn');
  await page.waitForSelector('#roleInput');
  check('空岗位可继续且保留为空', (await page.locator('#roleInput').inputValue()) === '');
  await ctx.close();

  /* ============ C2 打开分享链接 ============ */
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page2 = await ctx2.newPage();
  watch(page2, errs);
  await page2.goto(BASE + '/index.html?' + shareQuery, { waitUntil: 'load' });
  await page2.waitForSelector('.report', { timeout: 5000 });
  check('分享页提示条', await page2.locator('#shareRetestBtn').isVisible());
  check('分享页总分一致', (await page2.locator('.score-num').textContent()) === '66');
  check('分享页档位一致', (await page2.locator('.band-chip').textContent()) === '偏高');
  check('未填岗位用泛称', (await page2.locator('.role-line').textContent()) === '互联网 · 你的岗位');
  check('分享页只读不写本地草稿', (await page2.evaluate(() => localStorage.getItem('risk10010_state_v1'))) === null);
  await shot(page2, '09_分享链接打开_390.png');
  await page2.locator('#shareRetestBtn').click();
  await page2.waitForSelector('#profileNext');
  check('分享页去重测 → 选行业', (await page2.evaluate(() => location.search)) === '');
  await noOverflow(page2, '分享重测页');
  await ctx2.close();

  /* ============ C3 分享参数无效 ============ */
  const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page3 = await ctx3.newPage();
  watch(page3, errs);
  await page3.goto(BASE + '/index.html?c=156&a=75&p=63&i=internet&r=1', { waitUntil: 'load' });
  await page3.waitForSelector('.error-title');
  check('无效分享标题', (await page3.locator('.error-title').textContent()) === '分享链接参数无效');
  await shot(page3, '10_分享链接无效_390.png');
  await page3.click('#errorHomeBtn');
  await page3.waitForSelector('#startBtn');
  check('无效分享回封面清参数', (await page3.evaluate(() => location.search)) === '');
  await ctx3.close();

  /* ============ C4 失败态（?fail=1 一次） ============ */
  const ctx4 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page4 = await ctx4.newPage();
  watch(page4, errs);
  await page4.goto(BASE + '/index.html?slow=450&fail=1', { waitUntil: 'load' });
  await page4.waitForSelector('#demoBtn');
  await page4.click('#demoBtn');
  await page4.waitForSelector('.error-title', { timeout: 5000 });
  check('失败态标题', (await page4.locator('.error-title').textContent()) === '报告生成失败');
  await shot(page4, '11_生成失败_390.png');
  await page4.click('#retryBtn');
  await page4.waitForSelector('.report', { timeout: 5000 });
  check('重试成功出报告', (await page4.locator('.score-num').textContent()) === '66');
  await ctx4.close();

  /* ============ C5 桌面 1440 ============ */
  const ctx5 = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page5 = await ctx5.newPage();
  watch(page5, errs);
  await page5.goto(BASE + '/index.html', { waitUntil: 'load' });
  await page5.waitForSelector('#startBtn');
  const box = await page5.locator('.shell').boundingBox();
  check('桌面内容列宽 440', Math.abs(box.width - 440) <= 1, box);
  check('桌面水平居中', Math.abs(box.x - (1440 - 440) / 2) <= 1, box);
  await noOverflow(page5, '桌面封面');
  await shot(page5, '12_封面_1440.png');
  await page5.click('#demoBtn');
  await page5.waitForSelector('.report', { timeout: 5000 });
  await noOverflow(page5, '桌面报告');
  await shot(page5, '13_报告_1440.png');
  await ctx5.close();

  /* ============ C6 小屏 360 ============ */
  const ctx6 = await browser.newContext({ viewport: { width: 360, height: 800 }, deviceScaleFactor: 2 });
  const page6 = await ctx6.newPage();
  watch(page6, errs);
  await page6.goto(BASE + '/index.html', { waitUntil: 'load' });
  await page6.waitForSelector('#startBtn');
  await noOverflow(page6, '360 封面');
  await page6.click('#demoBtn');
  await page6.waitForSelector('.report', { timeout: 5000 });
  await noOverflow(page6, '360 报告');
  await shot(page6, '14_报告_360.png');
  await ctx6.close();

  /* ============ C7 演示直达参数 & fresh 清场 ============ */
  const ctx7 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page7 = await ctx7.newPage();
  watch(page7, errs);
  await page7.goto(BASE + '/index.html?demo=extremeLow', { waitUntil: 'load' });
  await page7.waitForSelector('.report', { timeout: 5000 });
  check('极端低总分 5', (await page7.locator('.score-num').textContent()) === '5');
  check('极端低档位 低', (await page7.locator('.band-chip').textContent()) === '低');
  check('极端低 3 条动作', (await page7.locator('.action-list li').count()) === 3);
  await shot(page7, '15_极端低_390.png');
  await page7.goto(BASE + '/index.html?demo=extremeHigh&fresh=1', { waitUntil: 'load' });
  await page7.waitForSelector('.report', { timeout: 5000 });
  check('极端高总分 95', (await page7.locator('.score-num').textContent()) === '95');
  check('极端高档位 高', (await page7.locator('.band-chip').textContent()) === '高');
  check('极端高 3 条动作', (await page7.locator('.action-list li').count()) === 3);
  await shot(page7, '16_极端高_390.png');
  await page7.goto(BASE + '/index.html?fresh=1', { waitUntil: 'load' });
  await page7.waitForSelector('#startBtn');
  check('fresh=1 清空草稿', (await page7.evaluate(() => localStorage.getItem('risk10010_state_v1'))) === null);
  check('fresh=1 清除按钮隐藏', await page7.locator('#clearBtn').isHidden());
  await ctx7.close();

  /* ============ C8 演示数据缺失 → 页面级错误卡 ============ */
  const ctx8 = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page8 = await ctx8.newPage();
  await page8.route('**/demo-data.js', (route) => route.fulfill({
    status: 200, contentType: 'application/javascript', body: '/* demo-data missing for QA */\n'
  }));
  await page8.goto(BASE + '/index.html', { waitUntil: 'load' });
  await page8.waitForSelector('.error-title');
  check('数据缺失错误卡', (await page8.locator('.error-title').textContent()) === '页面初始化失败');
  await shot(page8, '17_数据缺失_390.png');
  await ctx8.close();

  /* ============ C9 满屏展示模式（?record=1） ============ */
  const ctx9 = await browser.newContext({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5 });
  const page9 = await ctx9.newPage();
  watch(page9, errs);
  await page9.goto(BASE + '/index.html?record=1&fresh=1', { waitUntil: 'load' });
  await page9.waitForSelector('#startBtn');
  check('录制模式标记', (await page9.evaluate(() => document.body.dataset.record)) === '1');
  check('录制模式隐藏顶栏', await page9.locator('.topbar').isHidden());
  check('录制模式隐藏页脚', await page9.locator('.foot').isHidden());
  const m9 = await page9.evaluate(() => {
    const s = document.getElementById('startBtn').getBoundingClientRect();
    const n = document.querySelector('.cover-note').getBoundingClientRect();
    return { sh: document.documentElement.scrollHeight, vh: innerHeight, sb: Math.round(s.bottom), nb: Math.round(n.bottom), sw: document.documentElement.scrollWidth, iw: innerWidth };
  });
  check('录制封面一屏完整', m9.sh <= m9.vh && m9.sb <= m9.vh && m9.nb <= m9.vh, m9);
  check('录制封面无横向溢出', m9.sw <= m9.iw + 1, m9);
  await shot(page9, '18_录制模式_封面_1080x1920.png');
  await page9.click('#startBtn');
  await page9.waitForSelector('#profileNext');
  check('录制行业页一屏完整', await page9.evaluate(() => document.documentElement.scrollHeight <= innerHeight));
  await page9.click('#profileNext');
  await page9.waitForSelector('#nextBtn');
  check('录制答题页一屏完整', await page9.evaluate(() => document.documentElement.scrollHeight <= innerHeight));
  await page9.goto(BASE + '/index.html?record=1&fresh=1&demo=typical', { waitUntil: 'load' });
  await page9.waitForSelector('.report');
  await page9.waitForTimeout(900);
  check('录制报告首屏含分数卡与三行读数', await page9.evaluate(() => {
    const sc = document.querySelector('.score-card').getBoundingClientRect();
    const rd = document.querySelector('.readings').getBoundingClientRect();
    return sc.top >= 0 && rd.top < innerHeight && document.body.dataset.record === '1';
  }));
  await shot(page9, '19_录制模式_报告_1080x1920.png');
  const pngHeader = fs.readFileSync(path.join(SHOTS, '18_录制模式_封面_1080x1920.png'));
  check('录制模式截图 1080x1920', pngHeader.readUInt32BE(16) === 1080 && pngHeader.readUInt32BE(20) === 1920, [pngHeader.readUInt32BE(16), pngHeader.readUInt32BE(20)]);
  await ctx9.close();

  check('全程零 console/pageerror/请求失败', errs.length === 0, errs);
} catch (e) {
  fails.push('脚本异常: ' + e.message);
  console.error(e);
} finally {
  await browser.close();
}

console.log('QA PASS ' + pass + ' / ' + (pass + fails.length));
if (fails.length) {
  console.error('FAILED:\n  - ' + fails.join('\n  - '));
  process.exit(1);
}
