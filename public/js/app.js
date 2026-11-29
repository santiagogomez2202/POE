// ===== Helpers =====
const $ = (s) => document.querySelector(s);
const api = async (url, opts) => {
  const response = await fetch(url, opts);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data;
};
// Emoji for each category
const CAT = {
  Beverage:{e:'☕'}, Dairy:{e:'🥛'}, Sweetener:{e:'🍯'},
  Packaging:{e:'🥤'}, Pastry:{e:'🥐'}
};
const catLabel = (c) => c || '-';
// Escapes HTML so a name with special characters cannot break the page or inject code
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = (n) => '$' + Number(n || 0).toLocaleString('en-US', {minimumFractionDigits:0, maximumFractionDigits:0});

function toast(msg, tipo='info'){
  const t = document.createElement('div');
  t.className = 'toast ' + tipo; t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 4200);
}

// ==========================================
// GRAPHICAL USER INTERFACE EVENTS (POE RUBRIC REQUIREMENT)
// ==========================================

// Event #02: System Load / Initialization
document.addEventListener('DOMContentLoaded', () => {
  console.log('🖥️ [EVENT #02] System Load: Initializing dashboard and connections...');
  loadAll();
});

// Event #01: Timer / Polling (Heartbeat)
// Fallback in case the real-time connection (Event #11) is lost; the normal flow goes through SSE.
setInterval(() => {
  console.log('⏱️ [EVENT #01] Timer/Polling: Syncing inventory state in the background...');
  loadAll();
}, 15000); // Every 15 seconds

// Event #11: GUI State / Render Event
// The server notifies (Server-Sent Events) when something changes, and the table, alerts and chart
// update by themselves, without reloading the page, even when someone else made the change.
let refreshTimer;
const liveChannel = new EventSource('/api/events');
liveChannel.addEventListener('inventory-changed', (e) => {
  const info = JSON.parse(e.data);
  console.log(`📡 [EVENT #11] GUI Render: the server reported "${info.reason}", refreshing view...`);
  clearTimeout(refreshTimer);                 // groups bursts of events into a single refresh
  refreshTimer = setTimeout(loadAll, 150);
});
liveChannel.onerror = () => console.warn('📡 [EVENT #11] Real-time channel interrupted; the browser will retry on its own.');

// Event #03: Hotkeys / Shortcut Press
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.key === 's') {
    e.preventDefault();
    console.log('⌨️ [EVENT #03] Hotkey Press: Ctrl+S detected, opening the new supply modal.');
    openModal();
  }
  if (e.ctrlKey && e.key === 'r') {
    e.preventDefault();
    console.log('⌨️ [EVENT #03] Hotkey Press: Ctrl+R detected, reloading data manually.');
    loadAll();
    toast('Data reloaded manually', 'info');
  }
});

// Event #04: Cursor Tracking / Hover
document.querySelector('header').addEventListener('mousemove', (e) => {
  const coords = `X: ${e.offsetX} | Y: ${e.offsetY}`;
  $('#cursor-coords').textContent = coords;
});

// Event #05: Focus / Blur State Change
const searchInput = $('#search');
searchInput.addEventListener('focus', () => console.log('🎯 [EVENT #05] Focus: The user is searching the inventory.'));
searchInput.addEventListener('blur', () => console.log('💨 [EVENT #05] Blur: The user left the search box.'));

// ===== Tabs =====
document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav button').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  $('#tab-' + b.dataset.tab).classList.add('active');
});

$('#new-supply-button').addEventListener('click', openModal);
$('#close-modal-button').addEventListener('click', closeModal);
$('#product-form').addEventListener('submit', event => {
  event.preventDefault();
  saveProduct();
});
$('#movement-form').addEventListener('submit', event => {
  event.preventDefault();
  registerMovement();
});
$('#tbody-supplies').addEventListener('click', event => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const id = Number(button.dataset.id);
  if (button.dataset.action === 'edit') {
    edit(id);
  } else if (button.dataset.action === 'remove') {
    const product = productsCache.find(item => Number(item.id) === id);
    if (product) remove(id, product.name);
  }
});
$('#alert-list').addEventListener('click', event => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest('button[data-action="resolve"]');
  if (button) resolve(Number(button.dataset.id));
});

// ===== General load =====
let productsCache = [];
async function loadAll(){
  try {
    const [sum, products, alerts, movs, history, provs] = await Promise.all([
      api('/api/summary'), api('/api/products'), api('/api/alerts'),
      api('/api/movements'), api('/api/movements/history'), api('/api/suppliers')
    ]);
    productsCache = products;

    $('#k-supplies').textContent = sum.supplies;
    $('#k-alerts').textContent = sum.alerts;
    $('#k-critical').textContent = sum.critical;
    $('#k-value').textContent = money(sum.value);

    renderAlerts(alerts);
    renderTable(products);
    renderChart(movs);
    renderMovementTable(history);
    fillSelects(provs, products);
  } catch (error) {
    console.error('Error loading dashboard:', error);
  }
}

function renderAlerts(list){
  const c = $('#alert-list');
  if(!list.length){ c.innerHTML = '<p class="muted">✅ No alerts. Inventory at healthy levels.</p>'; return; }
  c.innerHTML = list.map(a => {
    const cat = CAT[a.category]?.e || '';
    return `<div class="alert">
      <div class="txt"><b>${cat} ${esc(a.name)}</b>
        <small>stock ${a.stock_at_detection} / min ${a.min_stock} · ${esc(a.unit)}</small></div>
      <button class="btn sm" type="button" data-action="resolve" data-id="${a.id}">✔ Resolved</button>
    </div>`;
  }).join('');
}

function renderTable(rows){
  const q = ($('#search').value || '').toLowerCase();
  const fc = $('#filter-cat').value;
  const fil = rows.filter(p =>
    (!fc || p.category === fc) &&
    (!q || p.name.toLowerCase().includes(q) || (p.category||'').toLowerCase().includes(q))
  );
  const tb = $('#tbody-supplies');
  if(!fil.length){ tb.innerHTML = '<tr><td colspan="7" class="muted">No results</td></tr>'; return; }
  tb.innerHTML = fil.map(p => {
    const crit = p.current_stock <= p.min_stock;
    const cat = CAT[p.category] || {e:''};
    return `<tr class="${crit?'critical':''}">
      <td>${cat.e} <b>${esc(p.name)}</b></td>
      <td><span class="chip ${esc(p.category)}">${esc(catLabel(p.category))}</span></td>
      <td>${esc(p.unit) || '-'}</td>
      <td>${p.current_stock}</td>
      <td>${p.min_stock}</td>
      <td>${crit ? '<span class="badge critical">🚨 Restock</span>' : '<span class="badge ok">🟢 OK</span>'}</td>
      <td>
        <button class="btn sm" type="button" title="Edit supply" data-action="edit" data-id="${p.id}">Edit</button>
        <button class="btn sm danger" type="button" data-action="remove" data-id="${p.id}">🗑</button>
      </td>
    </tr>`;
  }).join('');
}

let chart;
function renderChart(movs){
  const days = [...new Set(movs.map(m => String(m.day).slice(0,10)))].sort();
  const inf = days.map(d => movs.find(m => String(m.day).slice(0,10)===d && m.type==='inflow')?.total || 0);
  const outf = days.map(d => movs.find(m => String(m.day).slice(0,10)===d && m.type==='outflow')?.total || 0);
  if(chart) chart.destroy();
  chart = new Chart($('#chart-canvas'), {
    type:'bar',
    data:{ labels:days, datasets:[
      {label:'Inflows', data:inf, backgroundColor:'#2e7d32'},
      {label:'Outflows', data:outf, backgroundColor:'#c62828'}
    ]},
    options:{ responsive:true, plugins:{legend:{position:'bottom'}}, scales:{y:{beginAtZero:true, ticks:{precision:0}}} }
  });
}

function renderMovementTable(movements){
  const tbody = $('#tbody-movements');
  tbody.replaceChildren();
  if(!movements.length){
    const row = tbody.insertRow();
    const cell = row.insertCell();
    cell.colSpan = 5;
    cell.className = 'muted';
    cell.textContent = 'No movements recorded yet';
    return;
  }
  movements.forEach(m => {
    const row = tbody.insertRow();
    const date = new Date(m.created_at);
    const values = [
      Number.isNaN(date.getTime()) ? m.created_at : date.toLocaleString(),
      m.product_name,
      m.type,
      m.quantity,
      m.reason || '-'
    ];
    values.forEach((value, index) => {
      const cell = row.insertCell();
      if(index === 2){
        const badge = document.createElement('span');
        badge.className = `movement-type ${m.type}`;
        badge.textContent = m.type === 'inflow' ? 'Inflow' : 'Outflow';
        cell.appendChild(badge);
      } else {
        cell.textContent = value == null ? '-' : String(value);
      }
    });
  });
}

function fillSelects(provs, products){
  $('#p-supplier').innerHTML = '<option value="">(no supplier)</option>' +
    provs.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
  $('#mov-product').innerHTML = products.map(p =>
    `<option value="${p.id}">${(CAT[p.category]?.e||'')} ${esc(p.name)} (stock ${p.current_stock})</option>`
  ).join('');
}

// ===== CRUD (fires Event #10) =====
function openModal(){
  $('#modal-title').textContent = 'New supply';
  ['p-id','p-name','p-unit','p-cost','p-stock','p-min'].forEach(id => $('#'+id).value = '');
  $('#p-cat').value = 'Beverage'; $('#p-supplier').value = '';
  $('#modal').classList.add('open');
}
async function edit(id){
  try {
    const p = await api('/api/products/' + id);
    $('#modal-title').textContent = 'Edit supply';
    $('#p-id').value = p.id; $('#p-name').value = p.name; $('#p-cat').value = p.category;
    $('#p-unit').value = p.unit || ''; $('#p-cost').value = p.cost_price;
    $('#p-supplier').value = p.supplier_id || ''; $('#p-stock').value = p.current_stock; $('#p-min').value = p.min_stock;
    $('#modal').classList.add('open');
  } catch (error) {
    toast(`Could not load supply: ${error.message}`, 'critical');
  }
}
function closeModal(){ $('#modal').classList.remove('open'); }

async function saveProduct(){
  const id = $('#p-id').value;
  const currentStock = Number($('#p-stock').value);
  const minStock = Number($('#p-min').value);
  const costPrice = Number($('#p-cost').value);
  if (!Number.isInteger(currentStock) || currentStock < 0 ||
      !Number.isInteger(minStock) || minStock < 0 ||
      !Number.isFinite(costPrice) || costPrice < 0) {
    toast('Stock values must be non-negative whole numbers and the cost cannot be negative.', 'critical');
    return;
  }
  const body = {
    name: $('#p-name').value.trim(),
    category: $('#p-cat').value,
    unit: $('#p-unit').value.trim(),
    cost_price: costPrice,
    supplier_id: $('#p-supplier').value || null,
    current_stock: currentStock,
    min_stock: minStock,
  };
  if(!body.name){ toast('Name is required','critical'); return; }
  const url = id ? '/api/products/' + id : '/api/products';
  const method = id ? 'PUT' : 'POST';
  try {
    await api(url, { method, headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
  } catch (error) {
    toast(`Could not save supply: ${error.message}`, 'critical');
    return;
  }
  toast(id ? 'Supply updated' : 'Supply created', 'success');
  closeModal(); loadAll();
}

async function remove(id, name){
  if(!confirm(`Delete "${name}"?`)) return;
  try {
    await api('/api/products/' + id, { method:'DELETE' });
    toast('Supply deleted', 'info');
    loadAll();
  } catch (error) {
    toast(`Could not delete supply: ${error.message}`, 'critical');
  }
}

async function resolve(id){
  try {
    await api('/api/alerts/' + id + '/resolve', { method:'PATCH' });
    toast('Alert marked as resolved', 'success');
    loadAll();
  } catch (error) {
    toast(`Could not resolve alert: ${error.message}`, 'critical');
  }
}

// ===== Movement (fires Event #08: Critical Threshold) =====
async function registerMovement(){
  const selectedType = document.querySelector('input[name=type]:checked');
  if (!selectedType) {
    toast('Select a movement type', 'critical');
    return;
  }
  const type = selectedType.value;
  const quantity = Number($('#mov-qty').value);
  const body = {
    product_id: Number($('#mov-product').value),
    type,
    quantity,
    reason: $('#mov-reason').value || null,
  };
  if (!body.product_id || !Number.isInteger(quantity) || quantity <= 0) {
    toast('Select a supply and enter a positive whole-number quantity', 'critical');
    return;
  }
  try {
    const r = await api('/api/movements', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
    if(r.alert){
      toast(`⚠️ Automatic alert: "${r.product.name}" reached critical stock.`, 'critical');
    } else {
      toast('✅ Movement registered', 'success');
    }
    $('#mov-qty').value = 1; $('#mov-reason').value = '';
    loadAll();
  } catch (error) {
    toast(`Could not register movement: ${error.message}`, 'critical');
  }
}

// ===== Live filters =====
$('#search').oninput = () => renderTable(productsCache);
$('#filter-cat').onchange = () => renderTable(productsCache);