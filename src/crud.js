// CRUD endpoints para todas as tabelas
import { query } from './db.js';

// ========== CARGOS ==========
export async function listarCargos(req, res) {
  try {
    const result = await query('SELECT * FROM cargos ORDER BY id');
    res.json(result.rows);
  } catch (err) {
    console.error('Erro ao listar cargos:', err);
    res.status(500).json({ message: 'Erro ao listar cargos.' });
  }
}

export async function criarCargo(req, res) {
  const { nome, nivel } = req.body;
  if (!nome) {
    return res.status(400).json({ message: 'Nome é obrigatório.' });
  }
  try {
    const result = await query(
      'INSERT INTO cargos (nome, nivel) VALUES ($1, $2) RETURNING *',
      [nome, nivel || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao criar cargo:', err);
    res.status(500).json({ message: 'Erro ao criar cargo.' });
  }
}

export async function atualizarCargo(req, res) {
  const id = Number(req.params.id);
  const { nome, nivel } = req.body;
  if (!nome) {
    return res.status(400).json({ message: 'Nome é obrigatório.' });
  }
  try {
    const result = await query(
      'UPDATE cargos SET nome = $1, nivel = $2 WHERE id = $3 RETURNING *',
      [nome, nivel || null, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Cargo não encontrado.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao atualizar cargo:', err);
    res.status(500).json({ message: 'Erro ao atualizar cargo.' });
  }
}

export async function deletarCargo(req, res) {
  const id = Number(req.params.id);
  try {
    const result = await query('DELETE FROM cargos WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Cargo não encontrado.' });
    }
    res.status(204).send();
  } catch (err) {
    console.error('Erro ao deletar cargo:', err);
    res.status(500).json({ message: 'Erro ao deletar cargo.' });
  }
}

// ========== SETORES ==========
export async function listarSetores(req, res) {
  try {
    const result = await query('SELECT * FROM setores ORDER BY id');
    res.json(result.rows);
  } catch (err) {
    console.error('Erro ao listar setores:', err);
    res.status(500).json({ message: 'Erro ao listar setores.' });
  }
}

export async function criarSetor(req, res) {
  const { nome, tipo, estrategia_priorizacao, cooldown_dias_reavaliacao, ativo } = req.body;
  if (!nome || !tipo || !estrategia_priorizacao) {
    return res.status(400).json({ message: 'Nome, tipo e estratégia são obrigatórios.' });
  }
  try {
    const result = await query(
      'INSERT INTO setores (nome, tipo, estrategia_priorizacao, cooldown_dias_reavaliacao, ativo) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [nome, tipo, estrategia_priorizacao, cooldown_dias_reavaliacao || 30, ativo !== false]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao criar setor:', err);
    res.status(500).json({ message: 'Erro ao criar setor.' });
  }
}

export async function atualizarSetor(req, res) {
  const id = Number(req.params.id);
  const { nome, tipo, estrategia_priorizacao, cooldown_dias_reavaliacao, ativo } = req.body;
  if (!nome || !tipo || !estrategia_priorizacao) {
    return res.status(400).json({ message: 'Nome, tipo e estratégia são obrigatórios.' });
  }
  try {
    const result = await query(
      'UPDATE setores SET nome = $1, tipo = $2, estrategia_priorizacao = $3, cooldown_dias_reavaliacao = $4, ativo = $5 WHERE id = $6 RETURNING *',
      [nome, tipo, estrategia_priorizacao, cooldown_dias_reavaliacao || 30, ativo !== false, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Setor não encontrado.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao atualizar setor:', err);
    res.status(500).json({ message: 'Erro ao atualizar setor.' });
  }
}

export async function deletarSetor(req, res) {
  const id = Number(req.params.id);
  try {
    const result = await query('DELETE FROM setores WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Setor não encontrado.' });
    }
    res.status(204).send();
  } catch (err) {
    console.error('Erro ao deletar setor:', err);
    res.status(500).json({ message: 'Erro ao deletar setor.' });
  }
}

// ========== FUNCIONÁRIOS ==========
export async function listarFuncionarios(req, res) {
  try {
    const result = await query(
      `SELECT f.*, c.nome AS cargo_nome, s.nome AS setor_nome
       FROM funcionarios f
       LEFT JOIN cargos c ON c.id = f.cargo_id
       LEFT JOIN setores s ON s.id = f.setor_lotacao_id
       ORDER BY f.id`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Erro ao listar funcionários:', err);
    res.status(500).json({ message: 'Erro ao listar funcionários.' });
  }
}

export async function criarFuncionario(req, res) {
  const { nome, matricula, cargo_id, setor_lotacao_id, ativo } = req.body;
  if (!nome || !matricula || !cargo_id || !setor_lotacao_id) {
    return res.status(400).json({ message: 'Nome, matrícula, cargo e setor são obrigatórios.' });
  }
  try {
    const result = await query(
      'INSERT INTO funcionarios (nome, matricula, cargo_id, setor_lotacao_id, ativo) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [nome, matricula, cargo_id, setor_lotacao_id, ativo !== false]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao criar funcionário:', err);
    res.status(500).json({ message: 'Erro ao criar funcionário.' });
  }
}

export async function atualizarFuncionario(req, res) {
  const id = Number(req.params.id);
  const { nome, matricula, cargo_id, setor_lotacao_id, ativo } = req.body;
  if (!nome || !matricula || !cargo_id || !setor_lotacao_id) {
    return res.status(400).json({ message: 'Nome, matrícula, cargo e setor são obrigatórios.' });
  }
  try {
    const result = await query(
      'UPDATE funcionarios SET nome = $1, matricula = $2, cargo_id = $3, setor_lotacao_id = $4, ativo = $5 WHERE id = $6 RETURNING *',
      [nome, matricula, cargo_id, setor_lotacao_id, ativo !== false, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Funcionário não encontrado.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao atualizar funcionário:', err);
    res.status(500).json({ message: 'Erro ao atualizar funcionário.' });
  }
}

export async function deletarFuncionario(req, res) {
  const id = Number(req.params.id);
  try {
    const result = await query('DELETE FROM funcionarios WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Funcionário não encontrado.' });
    }
    res.status(204).send();
  } catch (err) {
    console.error('Erro ao deletar funcionário:', err);
    res.status(500).json({ message: 'Erro ao deletar funcionário.' });
  }
}

// ========== CANAIS DE ATENDIMENTO ==========
export async function listarCanais(req, res) {
  try {
    const result = await query('SELECT * FROM canais_atendimento ORDER BY id');
    res.json(result.rows);
  } catch (err) {
    console.error('Erro ao listar canais:', err);
    res.status(500).json({ message: 'Erro ao listar canais.' });
  }
}

export async function criarCanal(req, res) {
  const { nome } = req.body;
  if (!nome) {
    return res.status(400).json({ message: 'Nome é obrigatório.' });
  }
  try {
    const result = await query(
      'INSERT INTO canais_atendimento (nome) VALUES ($1) RETURNING *',
      [nome]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao criar canal:', err);
    res.status(500).json({ message: 'Erro ao criar canal.' });
  }
}

export async function atualizarCanal(req, res) {
  const id = Number(req.params.id);
  const { nome } = req.body;
  if (!nome) {
    return res.status(400).json({ message: 'Nome é obrigatório.' });
  }
  try {
    const result = await query(
      'UPDATE canais_atendimento SET nome = $1 WHERE id = $2 RETURNING *',
      [nome, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Canal não encontrado.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao atualizar canal:', err);
    res.status(500).json({ message: 'Erro ao atualizar canal.' });
  }
}

export async function deletarCanal(req, res) {
  const id = Number(req.params.id);
  try {
    const result = await query('DELETE FROM canais_atendimento WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Canal não encontrado.' });
    }
    res.status(204).send();
  } catch (err) {
    console.error('Erro ao deletar canal:', err);
    res.status(500).json({ message: 'Erro ao deletar canal.' });
  }
}

// ========== RELACIONAMENTO CARGO-SETOR ==========
export async function listarRelacionamentos(req, res) {
  try {
    const result = await query(
      `SELECT r.*, c.nome AS cargo_nome, so.nome AS setor_origem_nome, sa.nome AS setor_avaliado_nome
       FROM relacionamento_cargo_setor r
       LEFT JOIN cargos c ON c.id = r.cargo_id
       LEFT JOIN setores so ON so.id = r.setor_origem_id
       LEFT JOIN setores sa ON sa.id = r.setor_avaliado_id
       ORDER BY r.id`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('Erro ao listar relacionamentos:', err);
    res.status(500).json({ message: 'Erro ao listar relacionamentos.' });
  }
}

export async function criarRelacionamento(req, res) {
  const { cargo_id, setor_origem_id, setor_avaliado_id, grau_proximidade } = req.body;
  if (!cargo_id || !setor_origem_id || !setor_avaliado_id || grau_proximidade == null) {
    return res.status(400).json({ message: 'Todos os campos são obrigatórios.' });
  }
  try {
    const result = await query(
      'INSERT INTO relacionamento_cargo_setor (cargo_id, setor_origem_id, setor_avaliado_id, grau_proximidade) VALUES ($1, $2, $3, $4) RETURNING *',
      [cargo_id, setor_origem_id, setor_avaliado_id, grau_proximidade]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao criar relacionamento:', err);
    res.status(500).json({ message: 'Erro ao criar relacionamento.' });
  }
}

export async function atualizarRelacionamento(req, res) {
  const id = Number(req.params.id);
  const { cargo_id, setor_origem_id, setor_avaliado_id, grau_proximidade } = req.body;
  if (!cargo_id || !setor_origem_id || !setor_avaliado_id || grau_proximidade == null) {
    return res.status(400).json({ message: 'Todos os campos são obrigatórios.' });
  }
  try {
    const result = await query(
      'UPDATE relacionamento_cargo_setor SET cargo_id = $1, setor_origem_id = $2, setor_avaliado_id = $3, grau_proximidade = $4 WHERE id = $5 RETURNING *',
      [cargo_id, setor_origem_id, setor_avaliado_id, grau_proximidade, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Relacionamento não encontrado.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Erro ao atualizar relacionamento:', err);
    res.status(500).json({ message: 'Erro ao atualizar relacionamento.' });
  }
}

export async function deletarRelacionamento(req, res) {
  const id = Number(req.params.id);
  try {
    const result = await query('DELETE FROM relacionamento_cargo_setor WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Relacionamento não encontrado.' });
    }
    res.status(204).send();
  } catch (err) {
    console.error('Erro ao deletar relacionamento:', err);
    res.status(500).json({ message: 'Erro ao deletar relacionamento.' });
  }
}
