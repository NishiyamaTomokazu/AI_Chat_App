// AI_Chat_App のプログラム（ES モジュール）
<<<<<<< HEAD
// QRコードでつなぎ（WebRTC）、LED の色とチャットを送り合う。
// 受け取った LED の色は comm でマイコン（AI-1）に送る。
//
// つなぎ方はスター型: 1台が「親」になり、参加する人（子）と1人ずつつながる。
// 子は親とだけつながり、子どうしのデータは親が中継する。
//
// やり取りするデータ（JSON）。どれにも from（送った人のID）・name（ニックネーム）・to（'all' か 相手のID）が付く
//   {type:'hello'}                          子 → 親: つながったときに名前を知らせる
//   {type:'members', list:[{id,name,hub}]}  親 → 子: メンバーが変わったとき
//   {type:'chat', text, t}                  チャット（to は 'all'）
//   {type:'led', value, msgId}              LED の色（to は 'all' か 1人）
//   {type:'ledDone', msgId, ok}             LED をマイコンに送り終わった返事（to は LED を送った人）
=======
// QRコードで相手とつなぎ（WebRTC）、LED の色とチャットを送り合う。
// 受け取った LED の色は comm でマイコン（AI-1）に送る。
>>>>>>> d68de042607ae8e28cdf867176690cb6df26095d

import { comm } from './comm/comm.js';

const $ = id => document.getElementById(id);
<<<<<<< HEAD

const MAX_CHILDREN = 5;        // 親がつなげる人数（4人くらいでの利用を想定）
const CHAT_MAX = 200;          // チャット1回の文字数
const ACK_TIMEOUT_MS = 5000;   // LED の返事を待つ時間

const myId = Math.random().toString(36).slice(2, 8);   // この端末のID（ページを開くたびに変わる）
let myName = '';
let role = null;               // 'hub'（親）か 'child'（子）
let members = [];              // [{id, name, hub}] 自分も含む

// 親が使う
const children = new Map();    // 子のID → {pc, dc, name}
let pending = null;            // いまつないでいる途中の {pc, dc}
// 子が使う
let up = null;                 // 親との {pc, dc}
=======
let pc = null, dc = null;
>>>>>>> d68de042607ae8e28cdf867176690cb6df26095d

function log(msg) {
  $('log').textContent = new Date().toLocaleTimeString() + ' ' + msg + '\n' + $('log').textContent;
}
function setState(s) { $('state').textContent = s; log('状態: ' + s); }
<<<<<<< HEAD
const isOpen = dc => dc && dc.readyState === 'open';

/* ---------- ニックネーム ---------- */
try { $('nickname').value = localStorage.getItem('nickname') || ''; } catch (e) { /* 使えない環境では覚えない */ }
function takeName() {
  const n = $('nickname').value.trim().slice(0, 10);
  if (!n) { alert('ニックネームを入れてください'); $('nickname').focus(); return false; }
  myName = n;
  $('nickname').value = n;
  $('nickname').disabled = true;   // つないだあとは変えない
  try { localStorage.setItem('nickname', n); } catch (e) { /* 覚えられなくても続ける */ }
  return true;
}
=======
>>>>>>> d68de042607ae8e28cdf867176690cb6df26095d

/* ---------- マイコン（comm: iPad は FSK、Windows・ChromeOS は HID） ---------- */
function showMcuState() {
  const how = comm.mode === 'hid' ? 'USB' : '音声';
  $('mcuState').textContent = comm.connected ? `つながっています（${how}）` : `未接続（${how}でつなぎます）`;
  $('btnMcu').disabled = comm.connected;
}
showMcuState();
comm.addEventListener('status', showMcuState);

$('btnMcu').onclick = async () => {
  $('btnMcu').disabled = true;
  const ok = await comm.connect();   // クリックの中で呼ぶ（マイク許可・USBの選択画面）
  if (ok) {
    log('マイコンに接続（' + comm.mode + '）');
    await comm.sendHello();
  } else {
    log('マイコンに接続できませんでした: ' + (comm.lastError ? comm.lastError.message : ''));
  }
  showMcuState();
};

<<<<<<< HEAD
/* ---------- 送る・中継する ---------- */
function isConnected() {
  if (role === 'child') return isOpen(up && up.dc);
  if (role === 'hub') return [...children.values()].some(c => isOpen(c.dc));
  return false;
}

// 自分から送る（from・name を付ける）
function post(msg) {
  msg = { ...msg, from: myId, name: myName };
  if (role === 'child') { if (isOpen(up && up.dc)) up.dc.send(JSON.stringify(msg)); }
  else if (role === 'hub') route(msg, null);
}

// 親: 宛先を見て届ける。fromChild は受け取った子のID（親が自分で送るときは null）
function route(msg, fromChild) {
  const text = JSON.stringify(msg);
  if (msg.to === 'all') {
    for (const [id, c] of children) if (id !== fromChild && isOpen(c.dc)) c.dc.send(text);
    if (fromChild) handle(msg);              // 子から来た「全員あて」は親も受け取る
  } else if (msg.to === myId) {
    handle(msg);
  } else {
    const c = children.get(msg.to);
    if (c && isOpen(c.dc)) c.dc.send(text);
  }
}

// 自分あてのデータを受け取ったとき
function handle(m) {
  if (m.type === 'members' && role === 'child') setMembers(m.list);
  else if (m.type === 'chat' && typeof m.text === 'string') addChat('other', m.text.slice(0, CHAT_MAX), m.t, m.name);
  else if (m.type === 'led') receiveColor(m);
  else if (m.type === 'ledDone') onLedDone(m);
}

/* ---------- メンバー ---------- */
function setMembers(list) {
  const before = new Map(members.map(m => [m.id, m.name]));
  const after = new Map(list.map(m => [m.id, m.name]));
  if (members.length) {   // 最初の一覧では知らせない
    for (const [id, n] of after) if (!before.has(id)) addSystem(n + 'さんが入りました');
    for (const [id, n] of before) if (!after.has(id)) addSystem(n + 'さんが抜けました');
  }
  members = list;
  $('memberList').textContent = list.length
    ? list.map(m => m.name + (m.hub ? '（親）' : '') + (m.id === myId ? '［自分］' : '')).join('、')
    : '-';

  // 送り先の選択肢（自分以外）
  const sel = $('ledTo'), keep = sel.value;
  sel.innerHTML = '<option value="all">全員</option>';
  list.filter(m => m.id !== myId).forEach(m => {
    const o = document.createElement('option');
    o.value = m.id; o.textContent = m.name;
    sel.appendChild(o);
  });
  sel.value = [...sel.options].some(o => o.value === keep) ? keep : 'all';
  refreshUI();
}

// 親: いまのメンバーを全員に知らせる
function broadcastMembers() {
  const list = [{ id: myId, name: myName, hub: true },
    ...[...children].map(([id, c]) => ({ id, name: c.name, hub: false }))];
  setMembers(list);
  const text = JSON.stringify({ type: 'members', from: myId, name: myName, to: 'all', list });
  for (const c of children.values()) if (isOpen(c.dc)) c.dc.send(text);
}

function refreshUI() {
  const on = isConnected();
  setLedButtons(on && !waiting);
  setChatEnabled(on);
  if (role === 'hub') {
    const full = children.size >= MAX_CHILDREN;
    $('btnAdd').disabled = full;
    $('addNote').textContent = full ? 'これ以上はつなげません' : children.size + '人とつながっています';
  }
}

=======
>>>>>>> d68de042607ae8e28cdf867176690cb6df26095d
/* ---------- LED ---------- */
// 送る数字（赤1 + 緑2 + 青4 の足し算、消灯は 0）
const COLORS = [
  { name: '赤',   value: 1, css: '#e53935' },
  { name: '緑',   value: 2, css: '#43a047' },
  { name: '青',   value: 4, css: '#1e88e5' },
  { name: '黄色', value: 3, css: '#fdd835', light: true },
  { name: '紫',   value: 5, css: '#8e24aa' },
  { name: '水色', value: 6, css: '#4fc3f7', light: true },
  { name: '白',   value: 7, css: '#ffffff', light: true },
  { name: '消灯', value: 0, css: '#333333' },
];
const colorOf = v => COLORS.find(c => c.value === v);

<<<<<<< HEAD
let waiting = null;   // 返事を待っている LED: {msgId, left: Map(ID→名前), results: [], timer}
=======
const ACK_TIMEOUT_MS = 5000;   // 相手から返事が来ないときに、ボタンを戻すまでの時間
let waitingId = null, waitTimer = null;
>>>>>>> d68de042607ae8e28cdf867176690cb6df26095d

COLORS.forEach(c => {
  const b = document.createElement('button');
  b.className = 'ledBtn' + (c.light ? ' light' : '');
  b.style.background = c.css;
  b.textContent = c.name;
  b.disabled = true;
  b.onclick = () => sendColor(c);
  $('ledGrid').appendChild(b);
});
function setLedButtons(enabled) {
  document.querySelectorAll('.ledBtn').forEach(b => b.disabled = !enabled);
}
<<<<<<< HEAD
function showLamp(lampId, nameId, c, label) {
  $(lampId).style.background = c.css;
  $(nameId).textContent = c.name + '（' + c.value + '）' + label;
}

// 送る側: 送り先の全員から返事が来るまで、ボタンを押せなくする
function sendColor(c) {
  if (waiting || !isConnected()) return;
  const to = $('ledTo').value;
  const others = members.filter(m => m.id !== myId);
  const targets = to === 'all' ? others : others.filter(m => m.id === to);
  if (!targets.length) { $('ledMsg').textContent = '送る相手がいません'; return; }

  const msgId = myId + '-' + Date.now();
  waiting = { msgId, left: new Map(targets.map(m => [m.id, m.name])), results: [] };
  setLedButtons(false);
  showLamp('sentLamp', 'sentName', c, to === 'all' ? ' → 全員' : ' → ' + targets[0].name);
  $('ledMsg').textContent = c.name + 'を送っています…';
  post({ type: 'led', to, value: c.value, msgId });
  waiting.timer = setTimeout(finishWaiting, ACK_TIMEOUT_MS);
}
function onLedDone(m) {
  if (!waiting || m.msgId !== waiting.msgId || !waiting.left.has(m.from)) return;
  waiting.left.delete(m.from);
  waiting.results.push(m.name + ': ' + (m.ok ? '光りました' : 'マイコン未接続'));
  if (waiting.left.size === 0) finishWaiting();
}
function finishWaiting() {
  if (!waiting) return;
  clearTimeout(waiting.timer);
  const lines = waiting.results.concat([...waiting.left.values()].map(n => n + ': 返事なし'));
  $('ledMsg').textContent = lines.join(' ／ ');
  waiting = null;
  refreshUI();
}

// 受け取る側: マイコンに [248, 240, 数字] を送り、終わったら返事をする
async function receiveColor(m) {
  const c = colorOf(m.value);
  if (!c) return;
  showLamp('recvLamp', 'recvName', c, ' ← ' + m.name);
=======
function showLamp(lampId, nameId, c) {
  $(lampId).style.background = c.css;
  $(nameId).textContent = c.name + '（' + c.value + '）';
}

// 押した側: 相手に数字を送り、返事が来るまでボタンを押せなくする
function sendColor(c) {
  if (!dc || dc.readyState !== 'open' || waitingId) return;
  waitingId = Date.now();
  setLedButtons(false);
  showLamp('sentLamp', 'sentName', c);
  $('ledMsg').textContent = c.name + 'を送っています…';
  const msg = JSON.stringify({ type: 'led', value: c.value, id: waitingId });
  dc.send(msg);
  log('送信: ' + msg);
  waitTimer = setTimeout(() => finishWaiting('相手から返事がありませんでした'), ACK_TIMEOUT_MS);
}
function finishWaiting(text) {
  clearTimeout(waitTimer);
  waitingId = null;
  $('ledMsg').textContent = text;
  setLedButtons(dc && dc.readyState === 'open');
}

// 受け取った側: マイコンに [248, 240, 数字] を送り、終わったら返事をする
async function receiveColor(m) {
  const c = colorOf(m.value);
  if (!c) return;
  showLamp('recvLamp', 'recvName', c);
>>>>>>> d68de042607ae8e28cdf867176690cb6df26095d
  let ok = false;
  if (comm.connected) {
    ok = (await comm.sendLed(c.value)) !== false;
    log('マイコンへ送信: [248, 240, ' + c.value + ']');
  } else {
    log('マイコンにつながっていないので送れませんでした');
  }
<<<<<<< HEAD
  post({ type: 'ledDone', to: m.from, msgId: m.msgId, ok });
}

/* ---------- チャット ---------- */
function setChatEnabled(on) { $('chatText').disabled = !on; $('chatSend').disabled = !on; }
function addChat(who, text, t, name) {
  const div = document.createElement('div');
  div.className = 'msg ' + who;
  if (who === 'other') {
    const n = document.createElement('div');
    n.className = 'name';
    n.textContent = name || '?';
    div.appendChild(n);
  }
  const b = document.createElement('div');
  b.className = 'bubble';
  b.textContent = text;   // 文字として表示する（HTMLとしては扱わない）
  div.appendChild(b);
  if (who !== 'system') {
    const tm = document.createElement('time');
    tm.textContent = new Date(t || Date.now()).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
    div.appendChild(tm);
  }
  $('chatList').appendChild(div);
  $('chatList').scrollTop = $('chatList').scrollHeight;
}
const addSystem = text => addChat('system', text);

$('chatForm').onsubmit = e => {
  e.preventDefault();
  const text = $('chatText').value.trim().slice(0, CHAT_MAX);
  if (!text || !isConnected()) return;
  const t = Date.now();
  post({ type: 'chat', to: 'all', text, t });
=======
  if (dc && dc.readyState === 'open') dc.send(JSON.stringify({ type: 'ledDone', id: m.id, ok }));
}

/* ---------- チャット ---------- */
const CHAT_MAX = 200;   // 1回に送れる文字数
function setChatEnabled(on) { $('chatText').disabled = !on; $('chatSend').disabled = !on; }
function addChat(who, text, t) {
  const div = document.createElement('div');
  div.className = 'msg ' + who;
  const b = document.createElement('div');
  b.className = 'bubble';
  b.textContent = text;   // 文字として表示する（HTMLとしては扱わない）
  const tm = document.createElement('time');
  tm.textContent = (who === 'me' ? '自分 ' : '相手 ') + new Date(t || Date.now()).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
  div.append(b, tm);
  $('chatList').appendChild(div);
  $('chatList').scrollTop = $('chatList').scrollHeight;
}
$('chatForm').onsubmit = e => {
  e.preventDefault();
  const text = $('chatText').value.trim().slice(0, CHAT_MAX);
  if (!text || !dc || dc.readyState !== 'open') return;
  const t = Date.now();
  dc.send(JSON.stringify({ type: 'chat', text, t }));
>>>>>>> d68de042607ae8e28cdf867176690cb6df26095d
  addChat('me', text, t);
  $('chatText').value = '';
  $('chatText').focus();
};

/* ---------- 接続情報を短くする／元に戻す ---------- */
// 短い形: W2|o か a|ufrag|pwd|指紋(base64)|setup|候補1,候補2...（候補は「IP ポート」）
// 短くできないときは W1|o か a|SDPをdeflateしてbase64
const SETUP = { actpass: 'p', active: 'a', passive: 's' };
const SETUP_BACK = { p: 'actpass', a: 'active', s: 'passive' };

function hexToB64(hex) {
  const bytes = hex.split(':').map(h => parseInt(h, 16));
  return btoa(String.fromCharCode(...bytes));
}
function b64ToHex(b64) {
  return Array.from(atob(b64), c => c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')).join(':');
}

function compactSdp(desc) {
  const lines = desc.sdp.split(/\r?\n/);
  const get = p => (lines.find(l => l.startsWith(p)) || '').slice(p.length);
  const ufrag = get('a=ice-ufrag:'), pwd = get('a=ice-pwd:');
  const fp = get('a=fingerprint:'), setup = get('a=setup:'), mid = get('a=mid:');
  if (!ufrag || !pwd || !fp.startsWith('sha-256 ') || !SETUP[setup] || mid !== '0') return null;
  if (!lines.some(l => l.startsWith('m=application'))) return null;
  const cands = lines.filter(l => l.startsWith('a=candidate:'))
    .map(l => l.split(' '))
    .filter(p => p[2].toLowerCase() === 'udp' && p[7] === 'host')
    .map(p => p[4] + ' ' + p[5]);
  if (cands.length === 0) return null;
  return ['W2', desc.type === 'offer' ? 'o' : 'a', ufrag, pwd, hexToB64(fp.slice(8)), SETUP[setup], cands.join(',')].join('|');
}

function expandSdp(text) {
  const [, t, ufrag, pwd, fp, setup, candStr] = text.split('|');
  const cands = candStr.split(',').map((c, i) => {
    const [ip, port] = c.split(' ');
    return `a=candidate:${i + 1} 1 udp ${2122260223 - i} ${ip} ${port} typ host`;
  });
  const sdp = [
    'v=0', 'o=- ' + Date.now() + ' 2 IN IP4 127.0.0.1', 's=-', 't=0 0',
    'a=group:BUNDLE 0', 'a=msid-semantic: WMS',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
    ...cands,
    'a=ice-ufrag:' + ufrag, 'a=ice-pwd:' + pwd,
    'a=fingerprint:sha-256 ' + b64ToHex(fp),
    'a=setup:' + SETUP_BACK[setup], 'a=mid:0',
    'a=sctp-port:5000', 'a=max-message-size:262144', ''
  ].join('\r\n');
  return { type: t === 'o' ? 'offer' : 'answer', sdp };
}

async function deflateB64(str) {
  const cs = new CompressionStream('deflate-raw');
  const w = cs.writable.getWriter(); w.write(new TextEncoder().encode(str)); w.close();
  const u = new Uint8Array(await new Response(cs.readable).arrayBuffer());
  let s = ''; u.forEach(b => s += String.fromCharCode(b)); return btoa(s);
}
async function inflateB64(b64) {
  const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const ds = new DecompressionStream('deflate-raw');
  const w = ds.writable.getWriter(); w.write(bytes); w.close();
  return new TextDecoder().decode(await new Response(ds.readable).arrayBuffer());
}

async function encodeDesc(desc) {
  if (!$('fullInfo').checked) {
    const c = compactSdp(desc);
    if (c) return c;
    log('短い形にできないので、そのまま送ります');
  }
  return 'W1|' + (desc.type === 'offer' ? 'o' : 'a') + '|' + await deflateB64(desc.sdp);
}
async function decodeDesc(text) {
  text = text.trim();
  if (text.startsWith('W2|')) return expandSdp(text);
  if (text.startsWith('W1|')) {
    const [, t, b64] = text.split('|');
    return { type: t === 'o' ? 'offer' : 'answer', sdp: await inflateB64(b64) };
  }
  throw new Error('このアプリの接続情報ではありません');
}

/* ---------- QRコードの表示 ---------- */
function drawQr(canvas, text) {
  const qr = qrcode(0, 'L');
  qr.addData(text); qr.make();
  const n = qr.getModuleCount(), cell = 6, margin = 4 * cell;
  canvas.width = canvas.height = n * cell + margin * 2;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++)
    if (qr.isDark(y, x)) ctx.fillRect(margin + x * cell, margin + y * cell, cell, cell);
  log('QRコードを表示（' + text.length + '文字、' + n + '×' + n + '）');
}

/* ---------- カメラでQRコードを読み取る ---------- */
let camStream = null, facing = 'environment', scanResolve = null, scanTimer = null;
const scanCanvas = document.createElement('canvas');

async function startCamera() {
  stopCameraStream();
  camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing }, audio: false });
  const v = $('video'); v.srcObject = camStream; await v.play();
}
function stopCameraStream() {
  if (camStream) camStream.getTracks().forEach(t => t.stop());
  camStream = null;
  if (scanTimer) cancelAnimationFrame(scanTimer);
  scanTimer = null;
}
function scanLoop() {
  const v = $('video');
  if (v.readyState >= 2 && v.videoWidth) {
    const scale = Math.min(1, 800 / v.videoWidth);
    scanCanvas.width = Math.round(v.videoWidth * scale);
    scanCanvas.height = Math.round(v.videoHeight * scale);
    const ctx = scanCanvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(v, 0, 0, scanCanvas.width, scanCanvas.height);
    const img = ctx.getImageData(0, 0, scanCanvas.width, scanCanvas.height);
    const found = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
    if (found && found.data.startsWith('W')) {
      stopCameraStream(); $('cameraBox').hidden = true;
      const r = scanResolve; scanResolve = null; r && r(found.data);
      return;
    }
  }
  scanTimer = requestAnimationFrame(scanLoop);
}
async function scanQr() {
  $('cameraBox').hidden = false;
  try { await startCamera(); }
  catch (e) { log('カメラを使えませんでした: ' + e.name); $('cameraBox').hidden = true; return null; }
  log('QRコードを読み取り中');
  return new Promise(resolve => { scanResolve = resolve; scanLoop(); });
}
$('switchCam').onclick = async () => {
  facing = facing === 'environment' ? 'user' : 'environment';
  if (scanTimer) cancelAnimationFrame(scanTimer);
  try { await startCamera(); scanLoop(); } catch (e) { log('カメラを切り替えられませんでした: ' + e.name); }
};
$('stopCam').onclick = () => {
  stopCameraStream(); $('cameraBox').hidden = true;
  const r = scanResolve; scanResolve = null; r && r(null);
};

/* ---------- WebRTC ---------- */
function newPeer() {
<<<<<<< HEAD
  const pc = new RTCPeerConnection({ iceServers: [] }); // 外部サーバーなし
=======
  pc = new RTCPeerConnection({ iceServers: [] }); // 外部サーバーなし
>>>>>>> d68de042607ae8e28cdf867176690cb6df26095d
  pc.onicecandidate = e => { if (e.candidate && e.candidate.candidate) log('接続候補: ' + e.candidate.candidate); };
  pc.oniceconnectionstatechange = () => log('ICE: ' + pc.iceConnectionState);
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed') setState('つながりませんでした（端末同士の通信が止められている可能性）');
  };
<<<<<<< HEAD
  return pc;
}
function waitIceComplete(pc, timeoutMs = 4000) {
=======
}
function waitIceComplete(timeoutMs = 4000) {
>>>>>>> d68de042607ae8e28cdf867176690cb6df26095d
  return new Promise(resolve => {
    if (pc.iceGatheringState === 'complete') return resolve();
    const timer = setTimeout(resolve, timeoutMs);
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState === 'complete') { clearTimeout(timer); resolve(); }
    });
  });
}
<<<<<<< HEAD
function parse(text) {
  try { return JSON.parse(text); } catch (e) { return null; }
=======
function setupChannel(ch) {
  dc = ch;
  dc.onopen = () => { setState('つながりました'); setLedButtons(!waitingId); setChatEnabled(true); };
  dc.onclose = () => {
    setState('切れました');
    if (waitingId) finishWaiting('相手との接続が切れました');
    setLedButtons(false);
    setChatEnabled(false);
  };
  dc.onmessage = e => {
    log('受信: ' + e.data);
    let m;
    try { m = JSON.parse(e.data); } catch (err) { return; } // 形式が違うデータは表示だけ
    if (m.type === 'led') receiveColor(m);
    else if (m.type === 'chat' && typeof m.text === 'string') addChat('other', m.text.slice(0, CHAT_MAX), m.t);
    else if (m.type === 'ledDone' && m.id === waitingId) {
      finishWaiting(m.ok ? '相手のLEDに送りました' : '相手がマイコンにつながっていません');
    }
  };
>>>>>>> d68de042607ae8e28cdf867176690cb6df26095d
}
async function copyText(ta) {
  try { await navigator.clipboard.writeText(ta.value); log('コピーしました'); }
  catch (e) { ta.select(); document.execCommand('copy'); log('コピーしました（選択）'); }
}

<<<<<<< HEAD
/* ----- 親 ----- */
$('btnConnect').onclick = async () => {
  if (!takeName()) return;
  role = 'hub';
  $('roleBox').hidden = true; $('parentBox').hidden = false;
  setMembers([{ id: myId, name: myName, hub: true }]);
  await startOffer();
};
$('btnAdd').onclick = () => startOffer();

// 次の1人のための接続を作り、QRコードを出す
async function startOffer() {
  if (children.size >= MAX_CHILDREN) return;
  if (pending) { pending.pc.close(); pending = null; }
  $('addBox').hidden = true; $('offerArea').hidden = false;
  $('offerOut').value = ''; $('answerIn').value = '';
  const pc = newPeer();
  const dc = pc.createDataChannel('iot');
  pending = { pc, dc };
  setupHubChannel(pc, dc);
  await pc.setLocalDescription(await pc.createOffer());
  setState('接続情報を準備中');
  await waitIceComplete(pc);
  const text = await encodeDesc(pc.localDescription);
  $('offerOut').value = text;
  drawQr($('offerQr'), text);
  setState('QRコードを参加する人に読み取ってもらってください');
}

function setupHubChannel(pc, dc) {
  let childId = null;
  dc.onopen = () => {
    if (pending && pending.dc === dc) pending = null;
    $('offerArea').hidden = true; $('addBox').hidden = false;
    setState('つながりました');
    refreshUI();
  };
  dc.onmessage = e => {
    log('受信: ' + e.data);
    const m = parse(e.data);
    if (!m) return;
    if (m.type === 'hello' && !childId) {
      childId = String(m.from);
      children.set(childId, { pc, dc, name: String(m.name || '?').slice(0, 10) });
      broadcastMembers();
      return;
    }
    if (!childId) return;
    m.from = childId; m.name = children.get(childId).name;   // 送り主は親が決める
    route(m, childId);
  };
  // 抜けたとき（画面を閉じた・Wi-Fiが切れたなど）。dc の close は遅れることがあるので、接続の状態も見る
  const leave = () => {
    if (childId && children.get(childId) && children.get(childId).dc === dc) {
      children.delete(childId);
      broadcastMembers();
    }
    pc.close();
    refreshUI();
  };
  dc.onclose = leave;
  pc.addEventListener('connectionstatechange', () => {
    if (['disconnected', 'failed', 'closed'].includes(pc.connectionState) && childId) leave();
  });
}

async function applyAnswer(text) {
  if (!pending) return;
  try { await pending.pc.setRemoteDescription(await decodeDesc(text)); setState('接続中'); }
=======
// 親: 接続ボタン → QRコードを表示
$('btnConnect').onclick = async () => {
  $('roleBox').hidden = true; $('parentBox').hidden = false;
  newPeer();
  setupChannel(pc.createDataChannel('iot'));
  await pc.setLocalDescription(await pc.createOffer());
  setState('接続情報を準備中');
  await waitIceComplete();
  const text = await encodeDesc(pc.localDescription);
  $('offerOut').value = text;
  drawQr($('offerQr'), text);
  setState('QRコードを相手に読み取ってもらってください');
};
async function applyAnswer(text) {
  try { await pc.setRemoteDescription(await decodeDesc(text)); setState('接続中'); }
>>>>>>> d68de042607ae8e28cdf867176690cb6df26095d
  catch (e) { log('返事を読み込めませんでした: ' + e.message); }
}
$('scanAnswer').onclick = async () => {
  const text = await scanQr();
  if (!text) return;
  if (text.split('|')[1] !== 'a') { log('返事ではないQRコードです。相手の返事のQRコードを読み取ってください'); return; }
  await applyAnswer(text);
};
$('applyAnswerText').onclick = () => applyAnswer($('answerIn').value);

<<<<<<< HEAD
/* ----- 子 ----- */
$('btnJoin').onclick = async () => {
  if (!takeName()) return;
  role = 'child';
  $('roleBox').hidden = true; $('childBox').hidden = false;
  up = { pc: newPeer(), dc: null };
  up.pc.ondatachannel = e => setupChildChannel(e.channel);
  const text = await scanQr();
  if (text) await makeAnswer(text);
};

function setupChildChannel(dc) {
  up.dc = dc;
  dc.onopen = () => {
    setState('つながりました');
    dc.send(JSON.stringify({ type: 'hello', from: myId, name: myName, to: 'hub' }));
    refreshUI();
  };
  dc.onmessage = e => {
    log('受信: ' + e.data);
    const m = parse(e.data);
    if (m) handle(m);
  };
  let closed = false;
  const lost = () => {
    if (closed) return;
    closed = true;
    setState('親との接続が切れました');
    addSystem('親との接続が切れました');
    members = [];
    setMembers([]);
    finishWaiting();
    refreshUI();
  };
  dc.onclose = lost;
  up.pc.addEventListener('connectionstatechange', () => {
    if (['disconnected', 'failed', 'closed'].includes(up.pc.connectionState)) lost();
  });
}

=======
// 子: QRコードを読み取って参加 → 返事のQRコードを表示
>>>>>>> d68de042607ae8e28cdf867176690cb6df26095d
async function makeAnswer(text) {
  try {
    const desc = await decodeDesc(text);
    if (desc.type !== 'offer') { log('接続のQRコードではありません'); return; }
<<<<<<< HEAD
    await up.pc.setRemoteDescription(desc);
    await up.pc.setLocalDescription(await up.pc.createAnswer());
    setState('返事を準備中');
    await waitIceComplete(up.pc);
    const ans = await encodeDesc(up.pc.localDescription);
    $('answerOut').value = ans;
    drawQr($('answerQr'), ans);
    $('childHint').textContent = '読み取りました。';
    setState('返事のQRコードを親に読み取ってもらってください');
  } catch (e) { log('接続情報を読み込めませんでした: ' + e.message); }
}
$('applyOfferText').onclick = () => makeAnswer($('offerIn').value);
$('copyOffer').onclick = () => copyText($('offerOut'));
$('copyAnswer').onclick = () => copyText($('answerOut'));

// 画面を閉じるときは、接続をきちんと閉じて相手にすぐ伝える
window.addEventListener('pagehide', () => {
  if (up) up.pc.close();
  for (const c of children.values()) c.pc.close();
  if (pending) pending.pc.close();
});
=======
    await pc.setRemoteDescription(desc);
    await pc.setLocalDescription(await pc.createAnswer());
    setState('返事を準備中');
    await waitIceComplete();
    const ans = await encodeDesc(pc.localDescription);
    $('answerOut').value = ans;
    drawQr($('answerQr'), ans);
    $('childHint').textContent = '読み取りました。';
    setState('返事のQRコードを相手に読み取ってもらってください');
  } catch (e) { log('接続情報を読み込めませんでした: ' + e.message); }
}
$('btnJoin').onclick = async () => {
  $('roleBox').hidden = true; $('childBox').hidden = false;
  newPeer();
  pc.ondatachannel = e => setupChannel(e.channel);
  const text = await scanQr();
  if (text) await makeAnswer(text);
};
$('applyOfferText').onclick = () => makeAnswer($('offerIn').value);
$('copyOffer').onclick = () => copyText($('offerOut'));
$('copyAnswer').onclick = () => copyText($('answerOut'));
>>>>>>> d68de042607ae8e28cdf867176690cb6df26095d
