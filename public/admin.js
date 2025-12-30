// admin.js - CRUD completo para todas as tabelas

let currentData = {};

// ========== NAVEGAÇÃO ==========
document.querySelectorAll('.nav button[data-section]').forEach(btn => {
  btn.addEventListener('click', () => {
    const section = btn.dataset.section;
    document.querySelectorAll('.nav button').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById(section).classList.add('active');
    carregarSecao(section);
  });
});

function carregarSecao(section) {
  switch (section) {
    case 'cargos': carregarCargos(); break;
    case 'setores': carregarSetores(); break;
    case 'funcionarios': carregarFuncionarios(); break;
    case 'canais': carregarCanais(); break;
    case 'relacionamentos': carregarRelacionamentos(); break;
  }
}

// ========== UTILITÁRIOS ==========
function showToast(message, isError = false) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.toggle('error', isError);
  toast.classList.add('active');
  setTimeout(() => toast.classList.remove('active'), 3000);
}

function fecharModal(modalId) {
  document.getElementById(modalId).classList.remove('active');
}

async function api(url, options = {}) {
  try {
    const res = await fetch(url, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `HTTP ${res.status}`);
    }
    if (res.status === 204) return null;
    return await res.json();
  } catch (err) {
    showToast(err.message || 'Erro na requisição', true);
    throw err;
  }
}

// ========== CARGOS ==========
async function carregarCargos() {
  const data = await api('/api/cargos');
  currentData.cargos = data;
  const tbody = document.querySelector('#tableCargos tbody');
  tbody.innerHTML = data.map(c => `
    <tr>
      <td>${c.id}</td>
      <td>${c.nome}</td>
      <td>${c.nivel || '-'}</td>
      <td>
        <button class="btn btn-sm" onclick="editarCargo(${c.id})">Editar</button>
        <button class="btn btn-sm btn-danger" onclick="deletarCargo(${c.id})">Excluir</button>
      </td>
    </tr>
  `).join('');
}

function abrirModalCargo(id = null) {
  document.getElementById('modalCargoTitle').textContent = id ? 'Editar Cargo' : 'Novo Cargo';
  document.getElementById('cargoId').value = id || '';
  if (id) {
    const cargo = currentData.cargos.find(c => c.id === id);
    document.getElementById('cargoNome').value = cargo.nome;
    document.getElementById('cargoNivel').value = cargo.nivel || '';
  } else {
    document.getElementById('formCargo').reset();
  }
  document.getElementById('modalCargo').classList.add('active');
}

function editarCargo(id) { abrirModalCargo(id); }

async function salvarCargo(event) {
  event.preventDefault();
  const id = document.getElementById('cargoId').value;
  const body = {
    nome: document.getElementById('cargoNome').value,
    nivel: document.getElementById('cargoNivel').value || null,
  };
  if (id) {
    await api(`/api/cargos/${id}`, { method: 'PUT', body: JSON.stringify(body) });
    showToast('Cargo atualizado!');
  } else {
    await api('/api/cargos', { method: 'POST', body: JSON.stringify(body) });
    showToast('Cargo criado!');
  }
  fecharModal('modalCargo');
  carregarCargos();
}

async function deletarCargo(id) {
  if (!confirm('Confirma exclusão?')) return;
  await api(`/api/cargos/${id}`, { method: 'DELETE' });
  showToast('Cargo excluído!');
  carregarCargos();
}

// ========== SETORES ==========
async function carregarSetores() {
  const data = await api('/api/setores');
  currentData.setores = data;
  const tbody = document.querySelector('#tableSetores tbody');
  tbody.innerHTML = data.map(s => `
    <tr>
      <td>${s.id}</td>
      <td>${s.nome}</td>
      <td>${s.tipo}</td>
      <td>${s.estrategia_priorizacao}</td>
      <td>${s.cooldown_dias_reavaliacao}</td>
      <td>${s.ativo ? 'Sim' : 'Não'}</td>
      <td>
        <button class="btn btn-sm" onclick="editarSetor(${s.id})">Editar</button>
        <button class="btn btn-sm btn-danger" onclick="deletarSetor(${s.id})">Excluir</button>
      </td>
    </tr>
  `).join('');
}

function abrirModalSetor(id = null) {
  document.getElementById('modalSetorTitle').textContent = id ? 'Editar Setor' : 'Novo Setor';
  document.getElementById('setorId').value = id || '';
  if (id) {
    const setor = currentData.setores.find(s => s.id === id);
    document.getElementById('setorNome').value = setor.nome;
    document.getElementById('setorTipo').value = setor.tipo;
    document.getElementById('setorEstrategia').value = setor.estrategia_priorizacao;
    document.getElementById('setorCooldown').value = setor.cooldown_dias_reavaliacao;
    document.getElementById('setorAtivo').checked = setor.ativo;
  } else {
    document.getElementById('formSetor').reset();
  }
  document.getElementById('modalSetor').classList.add('active');
}

function editarSetor(id) { abrirModalSetor(id); }

async function salvarSetor(event) {
  event.preventDefault();
  const id = document.getElementById('setorId').value;
  const body = {
    nome: document.getElementById('setorNome').value,
    tipo: document.getElementById('setorTipo').value,
    estrategia_priorizacao: document.getElementById('setorEstrategia').value,
    cooldown_dias_reavaliacao: Number(document.getElementById('setorCooldown').value),
    ativo: document.getElementById('setorAtivo').checked,
  };
  if (id) {
    await api(`/api/setores/${id}`, { method: 'PUT', body: JSON.stringify(body) });
    showToast('Setor atualizado!');
  } else {
    await api('/api/setores', { method: 'POST', body: JSON.stringify(body) });
    showToast('Setor criado!');
  }
  fecharModal('modalSetor');
  carregarSetores();
}

async function deletarSetor(id) {
  if (!confirm('Confirma exclusão?')) return;
  await api(`/api/setores/${id}`, { method: 'DELETE' });
  showToast('Setor excluído!');
  carregarSetores();
}

// ========== FUNCIONÁRIOS ==========
async function carregarFuncionarios() {
  const data = await api('/api/funcionarios');
  currentData.funcionarios = data;
  const tbody = document.querySelector('#tableFuncionarios tbody');
  tbody.innerHTML = data.map(f => `
    <tr>
      <td>${f.id}</td>
      <td>${f.nome}</td>
      <td>${f.matricula}</td>
      <td>${f.cargo_nome || '-'}</td>
      <td>${f.setor_nome || '-'}</td>
      <td>${f.ativo ? 'Sim' : 'Não'}</td>
      <td>
        <button class="btn btn-sm" onclick="editarFuncionario(${f.id})">Editar</button>
        <button class="btn btn-sm btn-danger" onclick="deletarFuncionario(${f.id})">Excluir</button>
      </td>
    </tr>
  `).join('');
}

async function abrirModalFuncionario(id = null) {
  const cargos = await api('/api/cargos');
  const setores = await api('/api/setores');
  
  const selectCargo = document.getElementById('funcionarioCargo');
  selectCargo.innerHTML = cargos.map(c => `<option value="${c.id}">${c.nome}</option>`).join('');
  
  const selectSetor = document.getElementById('funcionarioSetor');
  selectSetor.innerHTML = setores.map(s => `<option value="${s.id}">${s.nome}</option>`).join('');

  document.getElementById('modalFuncionarioTitle').textContent = id ? 'Editar Funcionário' : 'Novo Funcionário';
  document.getElementById('funcionarioId').value = id || '';
  
  if (id) {
    const func = currentData.funcionarios.find(f => f.id === id);
    document.getElementById('funcionarioNome').value = func.nome;
    document.getElementById('funcionarioMatricula').value = func.matricula;
    document.getElementById('funcionarioCargo').value = func.cargo_id;
    document.getElementById('funcionarioSetor').value = func.setor_lotacao_id;
    document.getElementById('funcionarioAtivo').checked = func.ativo;
  } else {
    document.getElementById('formFuncionario').reset();
  }
  
  document.getElementById('modalFuncionario').classList.add('active');
}

function editarFuncionario(id) { abrirModalFuncionario(id); }

async function salvarFuncionario(event) {
  event.preventDefault();
  const id = document.getElementById('funcionarioId').value;
  const body = {
    nome: document.getElementById('funcionarioNome').value,
    matricula: document.getElementById('funcionarioMatricula').value,
    cargo_id: Number(document.getElementById('funcionarioCargo').value),
    setor_lotacao_id: Number(document.getElementById('funcionarioSetor').value),
    ativo: document.getElementById('funcionarioAtivo').checked,
  };
  if (id) {
    await api(`/api/funcionarios/${id}`, { method: 'PUT', body: JSON.stringify(body) });
    showToast('Funcionário atualizado!');
  } else {
    await api('/api/funcionarios', { method: 'POST', body: JSON.stringify(body) });
    showToast('Funcionário criado!');
  }
  fecharModal('modalFuncionario');
  carregarFuncionarios();
}

async function deletarFuncionario(id) {
  if (!confirm('Confirma exclusão?')) return;
  await api(`/api/funcionarios/${id}`, { method: 'DELETE' });
  showToast('Funcionário excluído!');
  carregarFuncionarios();
}

// ========== CANAIS ==========
async function carregarCanais() {
  const data = await api('/api/canais');
  currentData.canais = data;
  const tbody = document.querySelector('#tableCanais tbody');
  tbody.innerHTML = data.map(c => `
    <tr>
      <td>${c.id}</td>
      <td>${c.nome}</td>
      <td>
        <button class="btn btn-sm" onclick="editarCanal(${c.id})">Editar</button>
        <button class="btn btn-sm btn-danger" onclick="deletarCanal(${c.id})">Excluir</button>
      </td>
    </tr>
  `).join('');
}

function abrirModalCanal(id = null) {
  document.getElementById('modalCanalTitle').textContent = id ? 'Editar Canal' : 'Novo Canal';
  document.getElementById('canalId').value = id || '';
  if (id) {
    const canal = currentData.canais.find(c => c.id === id);
    document.getElementById('canalNome').value = canal.nome;
  } else {
    document.getElementById('formCanal').reset();
  }
  document.getElementById('modalCanal').classList.add('active');
}

function editarCanal(id) { abrirModalCanal(id); }

async function salvarCanal(event) {
  event.preventDefault();
  const id = document.getElementById('canalId').value;
  const body = { nome: document.getElementById('canalNome').value };
  if (id) {
    await api(`/api/canais/${id}`, { method: 'PUT', body: JSON.stringify(body) });
    showToast('Canal atualizado!');
  } else {
    await api('/api/canais', { method: 'POST', body: JSON.stringify(body) });
    showToast('Canal criado!');
  }
  fecharModal('modalCanal');
  carregarCanais();
}

async function deletarCanal(id) {
  if (!confirm('Confirma exclusão?')) return;
  await api(`/api/canais/${id}`, { method: 'DELETE' });
  showToast('Canal excluído!');
  carregarCanais();
}

// ========== RELACIONAMENTOS ==========
async function carregarRelacionamentos() {
  const data = await api('/api/relacionamentos');
  currentData.relacionamentos = data;
  const tbody = document.querySelector('#tableRelacionamentos tbody');
  tbody.innerHTML = data.map(r => `
    <tr>
      <td>${r.id}</td>
      <td>${r.cargo_nome || '-'}</td>
      <td>${r.setor_origem_nome || '-'}</td>
      <td>${r.setor_avaliado_nome || '-'}</td>
      <td>${r.grau_proximidade}</td>
      <td>
        <button class="btn btn-sm" onclick="editarRelacionamento(${r.id})">Editar</button>
        <button class="btn btn-sm btn-danger" onclick="deletarRelacionamento(${r.id})">Excluir</button>
      </td>
    </tr>
  `).join('');
}

async function abrirModalRelacionamento(id = null) {
  const cargos = await api('/api/cargos');
  const setores = await api('/api/setores');
  
  const selectCargo = document.getElementById('relacionamentoCargo');
  selectCargo.innerHTML = cargos.map(c => `<option value="${c.id}">${c.nome}</option>`).join('');
  
  const selectOrigem = document.getElementById('relacionamentoSetorOrigem');
  selectOrigem.innerHTML = setores.map(s => `<option value="${s.id}">${s.nome}</option>`).join('');
  
  const selectAvaliado = document.getElementById('relacionamentoSetorAvaliado');
  selectAvaliado.innerHTML = setores.map(s => `<option value="${s.id}">${s.nome}</option>`).join('');

  document.getElementById('modalRelacionamentoTitle').textContent = id ? 'Editar Relacionamento' : 'Novo Relacionamento';
  document.getElementById('relacionamentoId').value = id || '';
  
  if (id) {
    const rel = currentData.relacionamentos.find(r => r.id === id);
    document.getElementById('relacionamentoCargo').value = rel.cargo_id;
    document.getElementById('relacionamentoSetorOrigem').value = rel.setor_origem_id;
    document.getElementById('relacionamentoSetorAvaliado').value = rel.setor_avaliado_id;
    document.getElementById('relacionamentoProximidade').value = rel.grau_proximidade;
  } else {
    document.getElementById('formRelacionamento').reset();
  }
  
  document.getElementById('modalRelacionamento').classList.add('active');
}

function editarRelacionamento(id) { abrirModalRelacionamento(id); }

async function salvarRelacionamento(event) {
  event.preventDefault();
  const id = document.getElementById('relacionamentoId').value;
  const body = {
    cargo_id: Number(document.getElementById('relacionamentoCargo').value),
    setor_origem_id: Number(document.getElementById('relacionamentoSetorOrigem').value),
    setor_avaliado_id: Number(document.getElementById('relacionamentoSetorAvaliado').value),
    grau_proximidade: Number(document.getElementById('relacionamentoProximidade').value),
  };
  if (id) {
    await api(`/api/relacionamentos/${id}`, { method: 'PUT', body: JSON.stringify(body) });
    showToast('Relacionamento atualizado!');
  } else {
    await api('/api/relacionamentos', { method: 'POST', body: JSON.stringify(body) });
    showToast('Relacionamento criado!');
  }
  fecharModal('modalRelacionamento');
  carregarRelacionamentos();
}

async function deletarRelacionamento(id) {
  if (!confirm('Confirma exclusão?')) return;
  await api(`/api/relacionamentos/${id}`, { method: 'DELETE' });
  showToast('Relacionamento excluído!');
  carregarRelacionamentos();
}

// Carregar primeira seção
carregarCargos();
