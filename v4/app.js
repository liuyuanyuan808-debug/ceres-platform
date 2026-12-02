const { models: DATA, deviceTitle, reminderQueue, renderMessage } = window.V4FaultReview;
let model = 'm5';
let selected = null;
const isV3Pro = () => model === 'v3pro';
const queuePreset = 'reminder-queue';
const $ = selector => document.querySelector(selector);

function renderList() {
  const device = DATA[model];
  const fault = device.codes.find(([code]) => code === selected);
  const kind = isV3Pro() ? $('#fault-impact').value : fault?.[2];
  const canChooseSide = model === 'm5' && kind === 'blocking';
  const side = canChooseSide ? $('#fault-side').value : kind === 'blocking' ? 'L' : 'R';
  $('#fault-scenario').hidden = !isV3Pro() || !fault;
  $('#fault-side-scenario').hidden = !canChooseSide;
  const faultHint = model === 'm5' ? '发生阻断式故障时，也可点击整个故障奶碗。' : '';
  $('#summary').textContent = `${device.name} · 选择正常状态或错误码，点击设备上的叹号可查看异常提示。${faultHint}`;
  $('#count').textContent = `${device.codes.length} 个`;
  $('#normal-state').setAttribute('aria-pressed', String(!selected));
  $('#reminder-queue').hidden = model !== 'm5';
  $('#reminder-queue').setAttribute('aria-pressed', String(selected === queuePreset));
  $('#error-list').innerHTML = device.codes.map(([code, name, kind]) => {
    const active = code === selected;
    const kindLabel = isV3Pro() ? '阻断式提示 / 事件提醒' : kind === 'blocking' ? '阻断式提示' : '事件提醒';
    return `<button type="button" class="error-item ${active ? 'active' : ''}" data-code="${code}" aria-pressed="${active}"><span class="code">${code}</span><span><strong>${name}</strong><small>${kindLabel}</small></span></button>`;
  }).join('');
  renderPhone(device, fault, kind, side);
  renderCopy(fault, kind, side);
}

function renderPhone(device, fault, kind, side) {
  const params = new URLSearchParams({
    embed: '1',
    instance: `${model}-device-${selected || 'normal'}-${Date.now()}`,
    preset: 'normal',
    deviceFaultReview: '1',
  });
  if (model !== 'm5') {
    params.set('model', model);
    params.set('hideSync', '1');
  }
  if (selected === queuePreset) params.set('preset', queuePreset);
  if (fault) {
    const [code] = fault;
    const blocking = kind === 'blocking';
    if (blocking && model === 'm5') params.set('faultSide', side);
    params.set('displayCode', code);
    if (isV3Pro()) params.set('faultImpact', kind);
    params.set('preset', blocking ? 'blocking-open' : 'event-open');
    params.set('case', blocking ? 'E05' : 'E53');
  }
  $('#phone').innerHTML = `<iframe class="original-app" title="${device.name} 原版控制页" src="../app.html?${params}"></iframe>`;
}

function renderCopy(fault, kind, side) {
  $('[data-device-key]').hidden = selected !== 'U51' && selected !== queuePreset;
  if (selected === queuePreset) {
    $('.definition-cell').hidden = false;
    $('#copy-card').replaceChildren();
    for (const code of reminderQueue) {
      const card = document.createElement('div');
      card.className = 'copy-box';
      card.innerHTML = '<div class="code-large"></div><p></p>';
      card.firstElementChild.textContent = deviceTitle('R');
      renderMessage(card.lastElementChild, code);
      $('#copy-card').append(card);
    }
    $('#rule-card').innerHTML = '<div class="rule-box"><p>点击右侧橘黄色叹号，按异常首次收到的顺序查看。关闭当前提醒，继续查看下一条。</p></div>';
    return;
  }
  $('.definition-cell').hidden = !fault;
  if (!fault) return;
  const [code, , , rule] = fault;
  const title = kind === 'blocking' && isV3Pro() ? '设备异常' : deviceTitle(side);
  $('#copy-card').innerHTML = `<div class="copy-box"><div class="code-large">${title}</div><p></p></div>`;
  renderMessage($('#copy-card p'), code);
  const example = isV3Pro() && kind === 'reminder' ? '原型以右侧吸力调档受限为例。' : '';
  const syncRule = model === 'm5' && kind === 'blocking'
    ? `<p>出现故障时自动解除 Sync。故障侧置灰且不可选，可切换到正常侧继续使用。再次点击 Sync，仅短暂提示「${side === 'L' ? '左侧' : '右侧'}设备异常，无法同步」。</p>`
    : '';
  $('#rule-card').innerHTML = `<div class="rule-box"><p>${rule}${example}</p>${syncRule}</div>`;
}

$('[data-device-key]').addEventListener('click', event => {
  const action = 'press-device-key:' + event.currentTarget.dataset.deviceKey;
  $('.original-app').contentWindow.postMessage({type: 'review-command', action}, location.origin);
});
$('#fault-impact').addEventListener('change', renderList);
$('#fault-side').addEventListener('change', renderList);
$('#normal-state').addEventListener('click', () => {
  selected = null;
  renderList();
});
$('#reminder-queue').addEventListener('click', () => {
  selected = queuePreset;
  renderList();
});
$('#error-list').addEventListener('click', event => {
  const item = event.target.closest('[data-code]');
  if (!item) return;
  selected = item.dataset.code;
  renderList();
  $(`[data-code="${selected}"]`).focus({preventScroll: true});
});
$('.model-tabs').addEventListener('click', event => {
  const tab = event.target.closest('[data-model]');
  if (!tab || tab.dataset.model === model) return;
  model = tab.dataset.model;
  selected = null;
  document.querySelectorAll('.model-tab').forEach(button => {
    const active = button === tab;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });
  renderList();
});
renderList();

function fitPrototypePhone(){const stage=document.querySelector('.phone-stage'),shell=document.querySelector('.phone-shell');if(!stage||!shell)return;const scale=Math.min(1,Math.max(.72,(stage.clientHeight-8)/862,(stage.clientWidth-8)/404));shell.style.transform=`scale(${scale})`;stage.style.height=`${862*scale}px`;}
window.addEventListener('resize',fitPrototypePhone);requestAnimationFrame(fitPrototypePhone);
