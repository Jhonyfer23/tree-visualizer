// ═══════════════════════════════════════════════
//  APP.JS — Main controller
// ═══════════════════════════════════════════════

let currentTree = new SplayTree();
let currentType = 'splay';
let renderer;
let animSpeed = 800;

// step playback state
let steps = [];
let stepIndex = -1;
let autoTimer = null;
let isPlaying = false;

// ── Init ─────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('treeCanvas');
  renderer = new AnimatedRenderer(canvas);
  renderer.setTreeType('splay');
  updateStats();
});

// ── Tree switcher ─────────────────────────────────────────────
function switchTree(type) {
  currentType = type;
  if (type === 'splay') {
    currentTree = new SplayTree();
    document.getElementById('tabSplay').className = 'tree-tab active-splay';
    document.getElementById('tabTreap').className = 'tree-tab';
    document.getElementById('algoInfo').innerHTML =
      '<strong>Splay Tree</strong> — Árbol autoajustable donde cada operación lleva el nodo accedido a la raíz mediante rotaciones <em>zig</em>, <em>zig-zig</em> y <em>zig-zag</em>. Garantiza O(log n) amortizado sin almacenar información adicional.';
    document.getElementById('iExtraRow').style.display = 'none';
    updateComplexity('splay');
  } else {
    currentTree = new Treap();
    document.getElementById('tabSplay').className = 'tree-tab';
    document.getElementById('tabTreap').className = 'tree-tab active-treap';
    document.getElementById('algoInfo').innerHTML =
      '<strong>Treap</strong> — Árbol probabilístico que combina BST (por clave) y heap máximo (por prioridad aleatoria). Garantiza O(log n) en esperanza sin necesidad de rotaciones complejas.';
    document.getElementById('iExtraRow').style.display = 'flex';
    updateComplexity('treap');
  }
  renderer.setTreeType(type);
  renderer.render(null, new Set());
  steps = []; stepIndex = -1;
  updateStepButtons();
  updateStats();
}

function updateComplexity(type) {
  const body = document.getElementById('complexityBody');
  if (type === 'splay') {
    body.innerHTML = `
      <tr class="highlight-row"><td>Insertar</td><td>O(log n)*</td><td>O(n)</td></tr>
      <tr class="highlight-row"><td>Buscar</td><td>O(log n)*</td><td>O(n)</td></tr>
      <tr class="highlight-row"><td>Eliminar</td><td>O(log n)*</td><td>O(n)</td></tr>`;
  } else {
    body.innerHTML = `
      <tr class="highlight-row"><td>Insertar</td><td>O(log n)†</td><td>O(n)</td></tr>
      <tr class="highlight-row"><td>Buscar</td><td>O(log n)†</td><td>O(n)</td></tr>
      <tr class="highlight-row"><td>Eliminar</td><td>O(log n)†</td><td>O(n)</td></tr>`;
    document.querySelector('[style*="amortizado"]').textContent = '† esperado (probabilístico)';
  }
}

// ── Insert ─────────────────────────────────────────────────────
function insertNode() {
  const val = parseInt(document.getElementById('insertVal').value);
  if (isNaN(val)) { showToast('Ingresa un número válido'); return; }
  if (val < 0 || val > 9999) { showToast('Valor entre 0 y 9999'); return; }
  document.getElementById('insertVal').value = '';
  executeOp(() => currentTree.insert(val), 'INSERT', val);
}

function searchNode() {
  const val = parseInt(document.getElementById('searchVal').value);
  if (isNaN(val)) { showToast('Ingresa un número válido'); return; }
  executeOp(() => currentTree.search(val), 'SEARCH', val);
}

function deleteNode() {
  const val = parseInt(document.getElementById('searchVal').value);
  if (isNaN(val)) { showToast('Ingresa un número válido'); return; }
  document.getElementById('searchVal').value = '';
  executeOp(() => currentTree.delete(val), 'DELETE', val);
}

function clearTree() {
  currentTree = currentType === 'splay' ? new SplayTree() : new Treap();
  steps = []; stepIndex = -1;
  renderer.render(null, new Set());
  updateStats();
  updateStepButtons();
  addLog('—', 'Árbol reiniciado', 'log-rotate');
  showToast('Árbol limpiado');
}

// ── Bulk ops ───────────────────────────────────────────────────
function insertRandom(n) {
  const vals = [];
  for (let i = 0; i < n; i++) {
    const v = Math.floor(Math.random() * 99) + 1;
    vals.push(v);
    currentTree.insert(v);
  }
  renderer.render(
    currentType === 'splay' ? currentTree._snapshot() : currentTree._snapshot(),
    new Set()
  );
  updateStats();
  addLog('INSERT', `Bulk: [${vals.join(', ')}]`, 'log-insert');
  steps = []; stepIndex = -1;
  updateStepButtons();
  showToast(`${n} nodos insertados`);
}

function insertSorted(n) {
  const vals = [];
  for (let i = 1; i <= n; i++) {
    vals.push(i * 5);
    currentTree.insert(i * 5);
  }
  renderer.render(
    currentType === 'splay' ? currentTree._snapshot() : currentTree._snapshot(),
    new Set()
  );
  updateStats();
  addLog('INSERT', `Ordenados: [${vals.join(', ')}]`, 'log-insert');
  steps = []; stepIndex = -1;
  updateStepButtons();
  showToast(`${n} nodos ordenados insertados`);
}

// ── executeOp: run an operation and load its steps ────────────
function executeOp(op, label, val) {
  stopAuto();
  steps = op();
  stepIndex = 0;
  updateStepButtons();
  showStep(0);
  updateStats();

  const logClass = label === 'INSERT' ? 'log-insert' : label === 'DELETE' ? 'log-delete' : 'log-search';
  addLog(label, `Valor: ${val}`, logClass);
}

// ── Step controls ──────────────────────────────────────────────
function showStep(idx) {
  if (!steps.length || idx < 0 || idx >= steps.length) return;
  const step = steps[idx];

  // update canvas
  const hl = new Set(step.highlightIds || []);
  if (step.snapshot) {
    renderer.renderAnimated(step.snapshot, hl, Math.min(animSpeed * 0.6, 500));
  }

  // update step info
  const typeLabels = {
    rotate: '🔄 Rotación',
    highlight: '👁 Análisis',
    insert: '➕ Insertar',
    search: '🔍 Buscar',
    delete: '✕ Eliminar',
    done: '✅ Listo',
    notfound: '❌ No encontrado',
  };
  const label = typeLabels[step.type] || step.type;
  document.getElementById('stepInfo').innerHTML =
    `<span>${label}</span> — ${step.msg || ''} &nbsp;[${idx + 1}/${steps.length}]`;

  // inspector: find first highlighted node in snapshot
  if (step.snapshot && step.highlightIds && step.highlightIds.length > 0) {
    const found = findNodeById(step.snapshot, step.highlightIds[0]);
    if (found) updateInspector(found);
  }

  // add rotation log
  if (step.type === 'rotate') {
    addLog('ROTATE', step.msg, 'log-rotate');
  }
}

function nextStep() {
  if (stepIndex < steps.length - 1) {
    stepIndex++;
    showStep(stepIndex);
    updateStepButtons();
  }
}

function prevStep() {
  if (stepIndex > 0) {
    stepIndex--;
    showStep(stepIndex);
    updateStepButtons();
  }
}

function playAll() {
  if (isPlaying) { stopAuto(); return; }
  if (!steps.length) { showToast('Ejecuta una operación primero'); return; }
  isPlaying = true;
  document.getElementById('btnPlay').textContent = '⏸ Pausa';

  const playNext = () => {
    if (stepIndex < steps.length - 1) {
      stepIndex++;
      showStep(stepIndex);
      updateStepButtons();
      autoTimer = setTimeout(playNext, animSpeed);
    } else {
      stopAuto();
    }
  };
  playNext();
}

function stopAuto() {
  isPlaying = false;
  clearTimeout(autoTimer);
  document.getElementById('btnPlay').textContent = '▶ Auto';
}

function updateStepButtons() {
  document.getElementById('btnPrev').disabled = stepIndex <= 0;
  document.getElementById('btnNext').disabled = !steps.length || stepIndex >= steps.length - 1;
  document.getElementById('btnPlay').disabled = !steps.length;
}

// ── Stats ──────────────────────────────────────────────────────
function updateStats() {
  document.getElementById('statNodes').textContent = currentTree.getSize();
  document.getElementById('statHeight').textContent = currentTree.getHeight();
  document.getElementById('statRotations').textContent = currentTree.rotationCount;
  document.getElementById('statOps').textContent = currentTree.opCount;
}

// ── Inspector ──────────────────────────────────────────────────
function updateInspector(node) {
  document.getElementById('iVal').textContent = node.key;
  document.getElementById('iParent').textContent = node.parentKey ?? '— (raíz)';
  document.getElementById('iLeft').textContent = node.left ? node.left.key : '—';
  document.getElementById('iRight').textContent = node.right ? node.right.key : '—';
  if (currentType === 'treap' && node.priority !== undefined) {
    document.getElementById('iExtraKey').textContent = 'Prioridad';
    document.getElementById('iExtraVal').textContent = node.priority;
  }
}

function findNodeById(node, id) {
  if (!node) return null;
  if (node.id === id) return node;
  return findNodeById(node.left, id) || findNodeById(node.right, id);
}

// ── Log ───────────────────────────────────────────────────────
function addLog(type, msg, cls) {
  const log = document.getElementById('opLog');
  const el = document.createElement('div');
  el.className = 'log-entry';
  el.innerHTML = `<span class="log-type ${cls}">${type}</span>${msg}
    <span style="margin-left:auto;opacity:0.4;font-size:0.6rem">${new Date().toLocaleTimeString()}</span>`;
  log.prepend(el);
  // trim to 50 entries
  while (log.children.length > 50) log.removeChild(log.lastChild);
}

// ── Toast ─────────────────────────────────────────────────────
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2000);
}
