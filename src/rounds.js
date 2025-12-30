import { query } from './db.js';

function diffDays(a, b) {
  const ms = a.getTime() - b.getTime();
  return ms / (1000 * 60 * 60 * 24);
}

function normalizarDataISO(dateLike) {
  if (!dateLike) return new Date().toISOString().slice(0, 10);
  if (typeof dateLike === 'string') return dateLike.slice(0, 10);
  if (dateLike instanceof Date) return dateLike.toISOString().slice(0, 10);
  return new Date().toISOString().slice(0, 10);
}

export async function gerarRodadaAvaliacao(campanhaId, dataReferencia, options = {}) {
  const kRaw = Number(options.k);
  const K_CONVITES_POR_FUNCIONARIO = Number.isFinite(kRaw) && kRaw > 0 ? kRaw : 2;
  const dataRefISO = normalizarDataISO(dataReferencia);

  // Validar campanha
  const campRes = await query(
    'SELECT id, nome, data_inicio, data_fim, periodicidade FROM campanhas_avaliacao WHERE id = $1',
    [campanhaId]
  );
  if (campRes.rows.length === 0) {
    throw new Error('Campanha de avaliação não encontrada.');
  }

  const campanha = campRes.rows[0];

  // Buscar setores ativos
  const setoresRes = await query(
    'SELECT id, nome, tipo, estrategia_priorizacao, cooldown_dias_reavaliacao FROM setores WHERE ativo = TRUE ORDER BY id'
  );
  const setores = setoresRes.rows;
  if (setores.length === 0) {
    throw new Error('Nenhum setor ativo encontrado.');
  }

  // Buscar funcionários ativos
  const funcsRes = await query(
    'SELECT id, nome, cargo_id, setor_lotacao_id FROM funcionarios WHERE ativo = TRUE ORDER BY id'
  );
  const funcionarios = funcsRes.rows;
  if (funcionarios.length === 0) {
    throw new Error('Nenhum funcionário ativo encontrado.');
  }

  const N = funcionarios.length;
  const S = setores.length;

  // Definir quotas por funcionário e por setor
  const totalConvitesDesejados = N * K_CONVITES_POR_FUNCIONARIO;
  const mBase = Math.floor(totalConvitesDesejados / S);
  let resto = totalConvitesDesejados - mBase * S;

  const setoresById = new Map();
  setores.forEach((s) => {
    const quota = mBase + (resto > 0 ? 1 : 0);
    if (resto > 0) resto -= 1;
    setoresById.set(s.id, { ...s, quotaRestante: quota });
  });

  const funcsById = new Map();
  funcionarios.forEach((f) => {
    funcsById.set(f.id, { ...f, quotaRestante: K_CONVITES_POR_FUNCIONARIO });
  });

  // Interações por funcionário-setor
  const interacoesRes = await query(
    'SELECT funcionario_id, setor_atendido_id AS setor_id, COUNT(*)::int AS total FROM historico_interacoes GROUP BY funcionario_id, setor_atendido_id'
  );
  const interacoesPorPar = new Map(); // key: fId-sId
  interacoesRes.rows.forEach((r) => {
    interacoesPorPar.set(`${r.funcionario_id}-${r.setor_id}`, r.total);
  });

  const interacoesTotaisRes = await query(
    'SELECT funcionario_id, COUNT(*)::int AS total FROM historico_interacoes GROUP BY funcionario_id'
  );
  const interacoesTotaisPorFunc = new Map();
  interacoesTotaisRes.rows.forEach((r) => {
    interacoesTotaisPorFunc.set(r.funcionario_id, r.total);
  });

  // Relacionamento cargo-setor
  const relRes = await query(
    'SELECT cargo_id, setor_origem_id, setor_avaliado_id, grau_proximidade FROM relacionamento_cargo_setor'
  );
  const relMap = new Map(); // key: cargoId-origemId-setorId
  let maxGrau = 0;
  relRes.rows.forEach((r) => {
    relMap.set(`${r.cargo_id}-${r.setor_origem_id}-${r.setor_avaliado_id}`, Number(r.grau_proximidade));
    if (Number(r.grau_proximidade) > maxGrau) {
      maxGrau = Number(r.grau_proximidade);
    }
  });
  if (maxGrau === 0) {
    maxGrau = 1; // evita divisão por zero
  }

  // Últimas respostas por funcionário-setor para cooldown
  const ultRes = await query(
    "SELECT funcionario_id, setor_avaliado_id AS setor_id, MAX(data_resposta) AS ultima_resposta FROM convites_avaliacao WHERE status = 'RESPONDIDO' AND data_resposta IS NOT NULL GROUP BY funcionario_id, setor_avaliado_id"
  );
  const ultimaRespostaPorPar = new Map();
  ultRes.rows.forEach((r) => {
    if (r.ultima_resposta) {
      ultimaRespostaPorPar.set(`${r.funcionario_id}-${r.setor_id}`, new Date(r.ultima_resposta));
    }
  });

  const dataRefDate = new Date(dataRefISO);

  // Construir candidatos por setor
  const candidatosPorSetor = new Map(); // setorId -> [{ funcionarioId, score }]

  for (const func of funcionarios) {
    const funcExt = funcsById.get(func.id);
    const totalInteracoesFunc = interacoesTotaisPorFunc.get(func.id) || 0;

    for (const setor of setores) {
      const setorExt = setoresById.get(setor.id);

      // Cooldown: verificar última resposta
      const keyPar = `${func.id}-${setor.id}`;
      const ultimaResp = ultimaRespostaPorPar.get(keyPar);
      if (ultimaResp) {
        const dias = diffDays(dataRefDate, ultimaResp);
        if (dias < setorExt.cooldown_dias_reavaliacao) {
          continue; // ainda em cooldown
        }
      }

      // Score árvore
      const relKey = `${func.cargo_id}-${func.setor_lotacao_id}-${setor.id}`;
      const grau = relMap.get(relKey) || 0;
      const scoreArvore = grau / maxGrau;

      // Score contatos
      let scoreContatos = 0;
      if (totalInteracoesFunc > 0) {
        const interacoesPar = interacoesPorPar.get(keyPar) || 0;
        scoreContatos = interacoesPar / totalInteracoesFunc;
      }

      // Mistura conforme estratégia do setor
      let alpha = 0.5;
      let beta = 0.5;
      if (setorExt.estrategia_priorizacao === 'ARVORE') {
        alpha = 0.8;
        beta = 0.2;
      } else if (setorExt.estrategia_priorizacao === 'CONTATOS') {
        alpha = 0.2;
        beta = 0.8;
      }

      let peso = alpha * scoreArvore + beta * scoreContatos;
      if (peso === 0) {
        peso = 0.01; // pequeno peso mínimo para permitir alguma chance
      }

      if (!candidatosPorSetor.has(setor.id)) {
        candidatosPorSetor.set(setor.id, []);
      }
      candidatosPorSetor.get(setor.id).push({ funcionarioId: funcExt.id, score: peso });
    }
  }

  // Criar rodada
  const rodadaNumRes = await query(
    'SELECT COALESCE(MAX(numero_rodada), 0) + 1 AS next_num FROM rodadas_avaliacao WHERE campanha_id = $1',
    [campanhaId]
  );
  const nextNum = rodadaNumRes.rows[0].next_num;

  const rodadaRes = await query(
    'INSERT INTO rodadas_avaliacao (campanha_id, numero_rodada, data_referencia) VALUES ($1, $2, $3) RETURNING id',
    [campanhaId, nextNum, dataRefISO]
  );
  const rodadaId = rodadaRes.rows[0].id;

  // Atribuição greedy: garantir quotas aproximadas por setor e exatamente K por funcionário (quando possível)
  const convitesGerados = [];

  // Enquanto houver algum setor com quota > 0 e ainda existirem funcionários com quota
  while (true) {
    // Encontrar setor com maior quota restante e com candidatos
    let setorEscolhido = null;
    let maiorQuota = 0;

    for (const [setorId, setorExt] of setoresById.entries()) {
      if (setorExt.quotaRestante > maiorQuota) {
        const candidatos = candidatosPorSetor.get(setorId) || [];
        if (candidatos.length > 0) {
          maiorQuota = setorExt.quotaRestante;
          setorEscolhido = setorExt;
        }
      }
    }

    if (!setorEscolhido || maiorQuota <= 0) {
      break; // nada mais a atribuir
    }

    const candidatosSetor = candidatosPorSetor.get(setorEscolhido.id) || [];

    // Filtrar apenas funcionários com quota restante
    const candidatosValidos = candidatosSetor.filter((c) => {
      const fExt = funcsById.get(c.funcionarioId);
      return fExt && fExt.quotaRestante > 0;
    });

    if (candidatosValidos.length === 0) {
      // Nenhum funcionário disponível para este setor; zera quota para evitar loop infinito
      setorEscolhido.quotaRestante = 0;
      continue;
    }

    // Escolher candidato com maior score
    let melhor = candidatosValidos[0];
    for (const c of candidatosValidos) {
      if (c.score > melhor.score) {
        melhor = c;
      }
    }

    const funcEscolhido = funcsById.get(melhor.funcionarioId);
    if (!funcEscolhido || funcEscolhido.quotaRestante <= 0) {
      // Não deve ocorrer, mas por segurança: apenas avança para outro candidato
      const lista = candidatosPorSetor.get(setorEscolhido.id) || [];
      candidatosPorSetor.set(
        setorEscolhido.id,
        lista.filter((c) => c.funcionarioId !== melhor.funcionarioId)
      );
      continue;
    }

    // Inserir convite com proteção de unicidade em banco
    const insertRes = await query(
      "INSERT INTO convites_avaliacao (rodada_id, funcionario_id, setor_avaliado_id, status) VALUES ($1, $2, $3, 'PENDENTE') ON CONFLICT ON CONSTRAINT uq_convite_unico DO NOTHING RETURNING id",
      [rodadaId, funcEscolhido.id, setorEscolhido.id]
    );

    if (insertRes.rowCount === 0) {
      // Já existia um convite para este par nesta rodada: remove candidato e tenta outro
      const lista = candidatosPorSetor.get(setorEscolhido.id) || [];
      candidatosPorSetor.set(
        setorEscolhido.id,
        lista.filter((c) => c.funcionarioId !== funcEscolhido.id)
      );
      continue;
    }

    convitesGerados.push({
      rodadaId,
      funcionarioId: funcEscolhido.id,
      setorId: setorEscolhido.id,
    });

    // Atualizar quotas
    funcEscolhido.quotaRestante -= 1;
    setorEscolhido.quotaRestante -= 1;

    // Remover sempre o funcionário da lista de candidatos daquele setor.
    const lista = candidatosPorSetor.get(setorEscolhido.id) || [];
    candidatosPorSetor.set(
      setorEscolhido.id,
      lista.filter((c) => c.funcionarioId !== funcEscolhido.id)
    );
  }

  return {
    rodadaId,
    campanhaId,
    numeroRodada: nextNum,
    dataReferencia: dataRefISO,
    convitesPorFuncionario: K_CONVITES_POR_FUNCIONARIO,
    totalConvitesGerados: convitesGerados.length,
  };
}
