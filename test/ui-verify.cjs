const { spawn } = require('node:child_process');
const fs = require('node:fs');

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const BASE = process.argv[2] || 'http://localhost:8099';
const OUTDIR = process.argv[3] || 'C:/Users/8uNny/AppData/Local/Temp/mt-ux-final';
const profile = 'C:/Users/8uNny/AppData/Local/Temp/chrome-ux-' + Date.now();

fs.mkdirSync(OUTDIR, { recursive: true });

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--window-size=430,932',
    '--remote-debugging-port=9362',
    '--user-data-dir=' + profile,
    'about:blank',
  ],
  { stdio: 'ignore' }
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function getTarget() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch('http://127.0.0.1:9362/json/list');
      const list = await res.json();
      const page = list.find((item) => item.type === 'page');
      if (page) return page;
    } catch {}
    await sleep(250);
  }
  throw new Error('no devtools target');
}

async function main() {
  const page = await getTarget();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = new Map();
  const logs = [];
  const results = [];

  ws.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
      return;
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      logs.push(`[exception] ${d.text} ${d.exception?.description ?? ''}`.slice(0, 400));
    }
    if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(msg.params.type)) {
      logs.push(
        `[console.${msg.params.type}] ` +
          msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(' ').slice(0, 400)
      );
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const callId = ++id;
      pending.set(callId, resolve);
      ws.send(JSON.stringify({ id: callId, method, params }));
    });

  const ev = async (expression) => {
    const res = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.result?.exceptionDetails) {
      logs.push(`[eval] ${res.result.exceptionDetails.text}`);
      return undefined;
    }
    return res.result?.result?.value;
  };

  const bodyText = async () => (await ev('document.body.innerText')) || '';

  const shot = async (name) => {
    const res = await send('Page.captureScreenshot', { format: 'png' });
    if (res.result?.data) {
      fs.writeFileSync(`${OUTDIR}/${name}.png`, Buffer.from(res.result.data, 'base64'));
    }
  };

  const check = (label, condition, detail = '') => {
    results.push(
      `${condition ? 'PASS' : 'FAIL'}  ${label}${detail ? ' :: ' + String(detail).slice(0, 150) : ''}`
    );
  };

  // Dispatch the full pointer/mouse sequence on the element that owns the
  // handler. React Native Web listens to pointer events, so this is the same
  // path a real tap takes, without depending on viewport hit-testing.
  const activate = (selectorJs) =>
    ev(`
      (() => {
        const el = (${selectorJs});
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        const x = rect.x + rect.width / 2;
        const y = rect.y + rect.height / 2;
        const opts = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'touch', isPrimary: true };
        el.dispatchEvent(new PointerEvent('pointerdown', opts));
        el.dispatchEvent(new MouseEvent('mousedown', opts));
        el.dispatchEvent(new PointerEvent('pointerup', opts));
        el.dispatchEvent(new MouseEvent('mouseup', opts));
        el.dispatchEvent(new MouseEvent('click', opts));
        return (el.innerText || el.textContent || '').trim().slice(0, 40);
      })()
    `);

  const byText = (needle, { exact = false, last = false } = {}) => `
    (() => {
      const needle = ${JSON.stringify(needle)};
      const textOf = (el) => (el.innerText || el.textContent || '').trim().replace(/\\s+/g, ' ');
      const nodes = Array.from(document.querySelectorAll('div,span,button,a'))
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        })
        .filter((el) => {
          const t = textOf(el);
          return ${exact ? 't === needle' : 't.includes(needle)'};
        })
        .sort((a, b) => textOf(a).length - textOf(b).length);
      const pick = ${last ? 'nodes[nodes.length - 1]' : 'nodes[0]'};
      if (!pick) return null;
      return pick.closest('[role="button"],[role="tab"],button,a,[role="checkbox"],[role="radio"]') || pick;
    })()
  `;

  const byLabel = (label, prefix = false) => `
    (() => {
      const label = ${JSON.stringify(label)};
      const els = Array.from(document.querySelectorAll('[aria-label]'))
        .filter((el) => {
          const value = el.getAttribute('aria-label') || '';
          return ${prefix ? 'value.startsWith(label)' : 'value === label'};
        })
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
      return els[els.length - 1] || null;
    })()
  `;

  const clickText = async (needle, options = {}) => {
    const hit = await activate(byText(needle, options));
    await sleep(600);
    return hit;
  };

  const clickLabel = async (label, { prefix = false } = {}) => {
    const hit = await activate(byLabel(label, prefix));
    await sleep(600);
    return hit;
  };

  const submit = async (label) => {
    await ev(`
      (() => {
        document.querySelectorAll('div').forEach((node) => {
          if (node.scrollHeight > node.clientHeight + 4) node.scrollTop = node.scrollHeight;
        });
      })()
    `);
    await sleep(400);
    const hit = await activate(byText(label, { exact: true, last: true }));
    await sleep(600);
    return hit;
  };

  const waitFor = async (predicate, timeout = 6000, interval = 150) => {
    const started = Date.now();
    while (Date.now() - started < timeout) {
      if (await predicate()) return true;
      await sleep(interval);
    }
    return false;
  };

  const currentPath = async () => (await ev('location.pathname')) || '';

  const waitForPath = async (href) => {
    await waitFor(async () => (await currentPath()) === href);
    await sleep(500);
  };

  // Navigate like a tap on a link when one exists (tab bar), otherwise drive
  // Expo Router's web history listener directly. Several routes (e.g. /accounts)
  // have no anchor in the UI and are only reachable through router.push.
  const clickHref = async (href) => {
    const hit = await activate(`
      (() => {
        const anchors = Array.from(document.querySelectorAll('a'))
          .filter((a) => a.getAttribute('href') === ${JSON.stringify(href)});
        return anchors[0] || null;
      })()
    `);
    if (!hit) {
      await ev(`
        (() => {
          history.pushState({}, '', ${JSON.stringify(href)});
          dispatchEvent(new PopStateEvent('popstate'));
        })()
      `);
    }
    await waitForPath(href);
    return hit;
  };

  const fillField = async (label, value) => {
    const ok = await ev(`
      (() => {
        const label = ${JSON.stringify(label)};
        const inputs = Array.from(document.querySelectorAll('input,textarea'))
          .filter((el) => el.getAttribute('aria-label') === label)
          .filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          });
        const input = inputs[inputs.length - 1];
        if (!input) return false;
        const proto = input.tagName === 'TEXTAREA'
          ? window.HTMLTextAreaElement.prototype
          : window.HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, 'value').set.call(input, ${JSON.stringify(value)});
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        return input.value;
      })()
    `);
    await sleep(300);
    return ok;
  };

  await new Promise((resolve) => ws.addEventListener('open', resolve));
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 430,
    height: 932,
    deviceScaleFactor: 2,
    mobile: true,
  });

  await send('Page.navigate', { url: BASE + '/' });
  await sleep(7000);

  // ---------- First run ----------
  let body = await bodyText();
  check('first-run onboarding', body.includes('Mulai dari satu akun'), body.slice(0, 80));
  const tabBar = await ev(`(() => {
    const tabs = Array.from(document.querySelectorAll('[role="tab"]')).map((el) => el.getAttribute('aria-label'));
    const catat = document.querySelector('[aria-label="Catat transaksi"]');
    return { tabs, catatHref: catat?.getAttribute('href') ?? null };
  })()`);
  check(
    'custom tab bar with center record button',
    tabBar?.tabs?.join(',') === 'Beranda,Ledger,Planning,Laporan' && tabBar?.catatHref === '/record',
    JSON.stringify(tabBar)
  );
  await shot('01-first-run');

  // ---------- Create account ----------
  await clickText('Tambah akun');
  await sleep(2200);
  body = await bodyText();
  check('account form opens', body.includes('Nama akun') && body.includes('Saldo awal'), body.slice(0, 80));
  check('fill account name', (await fillField('Nama akun', 'Dompet')) === 'Dompet');
  const formattedBalance = await fillField('Saldo awal', '1500000');
  check('auto-format saldo awal', formattedBalance === '1.500.000', formattedBalance);
  await shot('02-account-form');
  await clickText('Simpan');
  await sleep(2500);
  body = await bodyText();
  check('save updates net worth', body.includes('1.500.000'), body.slice(0, 120));
  await shot('03-account-created');

  await clickHref('/accounts');
  body = await bodyText();
  check('account listed', body.includes('Dompet') && body.includes('1.500.000'), body.slice(0, 120));

  // ---------- Second account ----------
  await clickText('Tambah akun');
  await sleep(2200);
  await fillField('Nama akun', 'Bank');
  await fillField('Saldo awal', '0');
  await clickText('Simpan');
  await sleep(2500);
  await clickHref('/accounts');
  body = await bodyText();
  check('second account saved', body.includes('2 akun terdaftar'), body.slice(0, 120));

  // ---------- Transfer via full-screen record ----------
  await clickText('Transfer');
  await sleep(2200);
  body = await bodyText();
  check('record transfer opens', body.includes('Catat transaksi') && body.includes('Dari akun'), body.slice(0, 80));
  const formattedTransfer = await fillField('Nominal', '250000');
  check('auto-format transfer amount', formattedTransfer === '250.000', formattedTransfer);
  await shot('04-record-transfer');
  await submit('Simpan transfer');
  await sleep(2500);
  body = await bodyText();
  check(
    'transfer updates balances',
    body.includes('1.250.000') && body.includes('250.000'),
    body.slice(0, 200)
  );
  await shot('05-after-transfer');

  // ---------- Expense via record ----------
  await clickHref('/transactions');
  await clickLabel('Catat transaksi');
  await sleep(2200);
  body = await bodyText();
  check('record screen opens', body.includes('Simpan pengeluaran') && body.includes('Kelompok'), body.slice(0, 80));
  const formattedExpense = await fillField('Nominal', '25000');
  check('auto-format expense amount', formattedExpense === '25.000', formattedExpense);
  await clickLabel('Makan & Minum');
  await clickLabel('Dompet', { prefix: true });
  await shot('06-record-expense');
  const expenseSaved = await submit('Simpan pengeluaran');
  await sleep(2500);
  body = await bodyText();
  check(
    'expense listed',
    Boolean(expenseSaved) && body.includes('Makan & Minum') && body.includes('25.000'),
    `btn=${expenseSaved} ${body.slice(0, 90)}`
  );

  // ---------- Income via record ----------
  await clickLabel('Catat transaksi');
  await sleep(2200);
  await clickLabel('Pemasukan');
  await sleep(600);
  body = await bodyText();
  check('income form switches', body.includes('Gaji') && !body.includes('Kelompok'), body.slice(0, 100));
  await fillField('Nominal', '500000');
  await clickLabel('Gaji');
  await clickLabel('Bank', { prefix: true });
  await submit('Simpan pemasukan');
  await sleep(2500);
  body = await bodyText();
  check('income listed', body.includes('Gaji') && body.includes('500.000'), body.slice(0, 150));
  await shot('07-transactions-filled');

  // ---------- Filters ----------
  await clickLabel('Keluar');
  await sleep(1200);
  body = await bodyText();
  check('expense filter hides income', body.includes('Makan & Minum') && !body.includes('Gaji'), body.slice(0, 150));
  await clickLabel('Masuk');
  await sleep(1200);
  body = await bodyText();
  check('income filter hides expense', body.includes('Gaji') && !body.includes('Makan & Minum'), body.slice(0, 150));
  await clickLabel('Semua');
  await sleep(1000);
  await shot('08-filter-income');

  // ---------- Transaction detail sheet ----------
  await clickLabel('Detail transaksi Gaji');
  await sleep(1200);
  body = await bodyText();
  check('transaction detail opens', body.includes('Detail transaksi') && body.includes('Hapus transaksi'), body.slice(0, 120));
  await shot('09-transaction-detail');
  await clickLabel('Tutup');
  await sleep(900);

  // ---------- Dashboard command center ----------
  await clickHref('/');
  await sleep(2500);
  body = await bodyText();
  check('dashboard shows net worth', body.includes('1.975.000'), body.slice(0, 150));
  check('dashboard shows income', body.includes('500.000'), body.slice(0, 200));
  check('dashboard shows bucket breakdown', body.includes('Kebutuhan'), body.slice(0, 200));
  check(
    'dashboard quick actions',
    body.includes('Pengeluaran') && body.includes('Pemasukan') && body.includes('Transfer'),
    body.slice(0, 200)
  );
  check('dashboard left onboarding', !body.includes('Mulai dari satu akun'));
  await shot('10-dashboard-filled');

  // ---------- Planning hub ----------
  await clickHref('/planning');
  await sleep(1200);
  body = await bodyText();
  check(
    'planning hub renders entries',
    body.includes('Anggaran') &&
      body.includes('Jadwal rutin') &&
      body.includes('Target tabungan') &&
      body.includes('Utang & piutang') &&
      body.includes('Akun') &&
      body.includes('Kategori'),
    body.slice(0, 160)
  );
  await shot('11-planning');

  // ---------- Reports ----------
  await clickHref('/reports');
  await sleep(1500);
  body = await bodyText();
  // SectionHeader is rendered as an uppercase overline, so compare case-insensitively.
  const reportText = body.toLowerCase();
  check(
    'reports renders balance sheet and trend',
    reportText.includes('neraca') &&
      reportText.includes('ekuitas') &&
      reportText.includes('tren 6 bulan'),
    body.slice(0, 160)
  );
  await shot('11b-reports');

  // ---------- Budgets ----------
  await clickHref('/planning');
  await sleep(1000);
  await clickText('Anggaran', { exact: true });
  await sleep(1500);
  body = await bodyText();
  check('budget screen renders', body.includes('Total pemakaian'), body.slice(0, 100));
  await shot('11c-budgets');

  // ---------- Debt ----------
  await ev('window.history.back()');
  await sleep(1200);
  await clickText('Utang & piutang');
  await sleep(1800);
  await clickText('Tambah catatan');
  await sleep(2200);
  body = await bodyText();
  check('debt form opens', body.includes('Nama orang') && body.includes('Nominal'), body.slice(0, 80));
  await fillField('Nama orang', 'Budi');
  const formattedDebt = await fillField('Nominal', '100000');
  check('auto-format debt amount', formattedDebt === '100.000', formattedDebt);
  await submit('Simpan');
  await sleep(2500);
  body = await bodyText();
  check('debt saved', body.includes('Budi') && body.includes('100.000'), body.slice(0, 150));
  await shot('12-debt-created');

  await clickLabel('Bayar');
  await sleep(2200);
  body = await bodyText();
  check('pay debt sheet opens', body.includes('Bayar utang'), body.slice(0, 80));
  await shot('13-pay-debt');
  await submit('Konfirmasi bayar');
  await sleep(2500);
  body = await bodyText();
  check('debt marked paid', body.includes('Lunas'), body.slice(0, 150));
  await shot('14-debt-paid');

  // ---------- Targets ----------
  await clickHref('/planning');
  await sleep(1200);
  await clickText('Target tabungan', { exact: true });
  await sleep(1800);
  await clickText('Buat target', { exact: true });
  await sleep(2200);
  body = await bodyText();
  check('target form opens', body.includes('Nama target') && body.includes('Target nominal'), body.slice(0, 80));
  await fillField('Nama target', 'Dana darurat');
  await fillField('Target nominal', '5000000');
  await submit('Buat target');
  await sleep(2500);
  body = await bodyText();
  check('target saved', body.includes('Dana darurat') && body.includes('5.000.000'), body.slice(0, 150));
  await shot('15-targets');

  // ---------- Categories ----------
  await clickHref('/planning');
  await sleep(1200);
  await clickText('Kategori', { exact: true });
  await sleep(1800);
  body = await bodyText();
  check('categories render', body.includes('Makan & Minum') && body.includes('Kebutuhan'), body.slice(0, 80));
  check('auto category hidden from editing', !body.includes('Bayar Utang'));
  await clickLabel('Tambah sub-kategori');
  await sleep(1800);
  body = await bodyText();
  check('category sheet opens', body.includes('Sub-kategori baru'), body.slice(0, 80));
  await shot('16-category-sheet');

  // ---------- Export (via Reports) ----------
  await clickHref('/reports');
  await sleep(1500);
  await clickText('Ekspor & backup');
  await sleep(1800);
  body = await bodyText();
  check(
    'export screen renders',
    body.includes('Ekspor CSV') && body.includes('Buat backup') && body.includes('Pilih file backup'),
    body.slice(0, 100)
  );
  await shot('17-export');

  // ---------- Light mode ----------
  await ev('window.history.back()');
  await sleep(1500);
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-color-scheme', value: 'light' }],
  });
  await sleep(800);
  await clickHref('/');
  await sleep(1500);
  await shot('18-light-dashboard');
  await clickHref('/transactions');
  await sleep(1500);
  await shot('19-light-transactions');
  await clickHref('/accounts');
  await sleep(1200);
  await shot('20-light-accounts');
  await clickHref('/planning');
  await sleep(1200);
  await shot('21-light-planning');
  await clickHref('/reports');
  await sleep(1200);
  await shot('21b-light-reports');

  // ---------- Record screen light ----------
  await clickLabel('Catat transaksi');
  await sleep(1500);
  await shot('22-light-record');

  console.log('=== RESULTS ===');
  console.log(results.join('\n'));
  console.log('=== CONSOLE ERRORS ===');
  console.log(logs.length ? [...new Set(logs)].join('\n') : '(none)');
  const fails = results.filter((r) => r.startsWith('FAIL')).length;
  console.log(`=== SUMMARY: ${results.length - fails}/${results.length} passed ===`);

  ws.close();
  chrome.kill();
}

main().catch((error) => {
  console.error(error);
  chrome.kill();
  process.exit(1);
});
