import { query } from '../../src/db.js';

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomDateWithinDays(daysBack) {
  const now = new Date();
  const past = new Date(now.getTime() - daysBack * 24 * 60 * 60 * 1000);
  const time = randomInt(past.getTime(), now.getTime());
  return new Date(time);
}

async function seed() {
  console.log('Iniciando seed do banco NPS...');

  // Limpar dados existentes
  console.log('Limpando tabelas...');
  await query(
    'TRUNCATE TABLE convites_avaliacao, rodadas_avaliacao, campanhas_avaliacao, pesos_amostragem, historico_interacoes, relacionamento_cargo_setor, funcionarios, canais_atendimento, setores, cargos RESTART IDENTITY CASCADE'
  );

  // Cargos
  console.log('Inserindo cargos...');
  const cargoNomes = ['Atendente', 'Analista', 'Gerente', 'Coordenador', 'Diretor'];
  const cargoIds = [];
  for (const nome of cargoNomes) {
    const res = await query('INSERT INTO cargos (nome) VALUES ($1) RETURNING id', [nome]);
    cargoIds.push(res.rows[0].id);
  }

  // Setores (18)
  console.log('Inserindo setores...');
  const setorIds = [];
  for (let i = 1; i <= 18; i++) {
    const nome = `Setor ${String(i).padStart(2, '0')}`;
    const tipo = i <= 6 ? 'AGENCIA' : i <= 12 ? 'BACKOFFICE' : 'CORPORATIVO';
    const estrategia = i % 2 === 0 ? 'ARVORE' : 'CONTATOS';
    const res = await query(
      'INSERT INTO setores (nome, tipo, estrategia_priorizacao, cooldown_dias_reavaliacao, ativo) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [nome, tipo, estrategia, 30, true]
    );
    setorIds.push(res.rows[0].id);
  }

  // Canais de atendimento
  console.log('Inserindo canais de atendimento...');
  const canais = ['Telefone', 'Email', 'Chat', 'Presencial'];
  const canalIds = [];
  for (const nome of canais) {
    const res = await query('INSERT INTO canais_atendimento (nome) VALUES ($1) RETURNING id', [nome]);
    canalIds.push(res.rows[0].id);
  }

  // Funcionários (200)
  console.log('Inserindo funcionarios...');
  const funcionarioIds = [];
  for (let i = 1; i <= 200; i++) {
    const nome = `Funcionario ${String(i).padStart(3, '0')}`;
    const matricula = `F${String(i).padStart(4, '0')}`;
    const cargoId = cargoIds[randomInt(0, cargoIds.length - 1)];
    const setorLotacaoId = setorIds[randomInt(0, setorIds.length - 1)];
    const res = await query(
      'INSERT INTO funcionarios (nome, matricula, cargo_id, setor_lotacao_id, ativo) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [nome, matricula, cargoId, setorLotacaoId, true]
    );
    funcionarioIds.push(res.rows[0].id);
  }

  // Relacionamento cargo-setor (básico: proximidade 1.0 para mesmo setor origem/avaliado)
  console.log('Inserindo relacionamentos cargo-setor...');
  for (const cargoId of cargoIds) {
    for (const setorId of setorIds) {
      await query(
        'INSERT INTO relacionamento_cargo_setor (cargo_id, setor_origem_id, setor_avaliado_id, grau_proximidade) VALUES ($1, $2, $3, $4)',
        [cargoId, setorId, setorId, 1.0]
      );
    }
  }

  // Histórico de interações (1000 registros aleatórios nos últimos 180 dias)
  console.log('Inserindo historico de interacoes...');
  const totalInteracoes = 1000;
  for (let i = 0; i < totalInteracoes; i++) {
    const funcionarioId = funcionarioIds[randomInt(0, funcionarioIds.length - 1)];
    const setorAtendidoId = setorIds[randomInt(0, setorIds.length - 1)];
    const canalId = canalIds[randomInt(0, canalIds.length - 1)];
    const data = randomDateWithinDays(180);
    await query(
      'INSERT INTO historico_interacoes (funcionario_id, setor_atendido_id, canal_id, data_hora) VALUES ($1, $2, $3, $4)',
      [funcionarioId, setorAtendidoId, canalId, data]
    );
  }

  // Campanha de avaliacao exemplo
  console.log('Inserindo campanha de avaliacao...');
  const hoje = new Date();
  const dataInicio = hoje.toISOString().slice(0, 10);
  const dataFim = new Date(hoje.getTime() + 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await query(
    'INSERT INTO campanhas_avaliacao (nome, data_inicio, data_fim, periodicidade) VALUES ($1, $2, $3, $4)',
    ['Campanha NPS 6 meses', dataInicio, dataFim, 'SEMANAL']
  );

  console.log('Seed concluido com sucesso.');
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Erro ao executar seed:', err);
    process.exit(1);
  });
