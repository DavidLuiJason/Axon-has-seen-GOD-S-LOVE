// Phone layout: code first. Run and Stop stay on top; files, actions and panels open only when asked.
const $ = (id) => document.getElementById(id);
export function installMobile(hooks = {}) {
  const body = document.body; const top = document.querySelector('.top-actions');
  const show = (name) => { if (name) document.activeElement?.blur?.();  for (const other of ['menu', 'files', 'panel']) body.classList.toggle(other, other === name); };
  const toggle = (name) => show(body.classList.contains(name) ? '' : name);
  top.prepend($('runButton'), $('stopButton'));
  const bar = document.querySelector('.toolbar');
  const extra = (label, action) => { const b = document.createElement('button'); b.className = 'button small'; b.textContent = label; b.onclick = action; bar.prepend(b); };
  if (hooks.selfCheck) extra('Self-check', () => { show('panel'); void hooks.selfCheck(); });
  extra('About', () => { show(''); $('infoDialog').showModal(); });
  extra('New project', () => { show(''); $('newProjectButton').click(); });
  extra('Open project', () => { show(''); $('openProjectButton').click(); });
  extra('Output and tools', () => show('panel'));
  const close = document.createElement('button'); close.className = 'button small'; close.id = 'closePanel'; close.textContent = '✕ Close'; close.onclick = () => show('');
  document.querySelector('.panel-tabs').prepend(close);
  $('settingsButton').onclick = () => toggle('menu');
  $('filesButton').onclick = () => toggle('files');
  bar.addEventListener('click', (event) => { if (event.target.closest('button')) body.classList.remove('menu'); });
  $('fileTree').addEventListener('click', (event) => { if (event.target.closest('button')) show(''); });
  const status = $('runStatus'); document.querySelector('.topbar').after(status);
  new MutationObserver(() => {
    const text = status.textContent;
    status.dataset.state = /^(Loading|Preparing|Running|Queued)/.test(text) ? 'busy' : /^(Completed|Not running)/.test(text) ? 'done' : 'attention';
    if (text !== 'Not running') show('panel');
  }).observe(status, {childList: true, characterData: true, subtree: true});
  for (const id of ['problemsPanel', 'previewPanel', 'changesPanel'])
    new MutationObserver(() => { if (!$(id).classList.contains('hidden')) show('panel'); }).observe($(id), {attributes: true, attributeFilter: ['class']});
}
