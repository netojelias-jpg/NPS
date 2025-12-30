// Entry point para o backend NPS (Node.js)
import express from 'express';
import { testConnection, query } from './db.js';
import { gerarRodadaAvaliacao } from './rounds.js';
import * as crud from './crud.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// ========== CRUD ENDPOINTS ==========
// Cargos
app.get('/api/cargos', crud.listarCargos);
app.post('/api/cargos', crud.criarCargo);
app.put('/api/cargos/:id', crud.atualizarCargo);
app.delete('/api/cargos/:id', crud.deletarCargo);

// Setores
app.get('/api/setores', crud.listarSetores);
app.post('/api/setores', crud.criarSetor);
app.put('/api/setores/:id', crud.atualizarSetor);
app.delete('/api/setores/:id', crud.deletarSetor);

// Funcionários
app.get('/api/funcionarios', crud.listarFuncionarios);
app.post('/api/funcionarios', crud.criarFuncionario);
app.put('/api/funcionarios/:id', crud.atualizarFuncionario);
app.delete('/api/funcionarios/:id', crud.deletarFuncionario);

// Canais
app.get('/api/canais', crud.listarCanais);
app.post('/api/canais', crud.criarCanal);
app.put('/api/canais/:id', crud.atualizarCanal);
app.delete('/api/canais/:id', crud.deletarCanal);

// Relacionamentos
app.get('/api/relacionamentos', crud.listarRelacionamentos);
app.post('/api/relacionamentos', crud.criarRelacionamento);
app.put('/api/relacionamentos/:id', crud.atualizarRelacionamento);
app.delete('/api/relacionamentos/:id', crud.deletarRelacionamento);

// Listar campanhas
// GET /campanhas
app.get('/campanhas', async (req, res) => {
	try {
		const result = await query(
			'SELECT id, nome, data_inicio, data_fim, periodicidade FROM campanhas_avaliacao ORDER BY id'
		);
		res.json(result.rows);
	} catch (err) {
		console.error('Erro ao listar campanhas:', err);
		res.status(500).json({ message: 'Erro ao listar campanhas.' });
	}
});

// Criar nova campanha automaticamente (id autoincremento)
// POST /campanhas { nome?: string, dataInicio?: 'YYYY-MM-DD', dataFim?: 'YYYY-MM-DD', periodicidade?: string }
app.post('/campanhas', async (req, res) => {
	const hoje = new Date();
	const defaultInicio = hoje.toISOString().slice(0, 10);
	const defaultFim = new Date(hoje.getTime() + 180 * 24 * 60 * 60 * 1000)
		.toISOString()
		.slice(0, 10);

	const { nome, dataInicio, dataFim, periodicidade } = req.body || {};

	const nomeFinal = nome || `Campanha NPS ${defaultInicio}`;
	const dataInicioFinal = dataInicio || defaultInicio;
	const dataFimFinal = dataFim || defaultFim;
	const periodicidadeFinal = periodicidade || 'SEMANAL';

	try {
		const result = await query(
			'INSERT INTO campanhas_avaliacao (nome, data_inicio, data_fim, periodicidade) VALUES ($1, $2, $3, $4) RETURNING id, nome, data_inicio, data_fim, periodicidade',
			[nomeFinal, dataInicioFinal, dataFimFinal, periodicidadeFinal]
		);
		res.status(201).json(result.rows[0]);
	} catch (err) {
		console.error('Erro ao criar campanha:', err);
		res.status(500).json({ message: 'Erro ao criar campanha.' });
	}
});

// Endpoint para gerar uma nova rodada de avaliacao para uma campanha
// POST /campanhas/:id/rodadas { dataReferencia?: 'YYYY-MM-DD', k?: number }
app.post('/campanhas/:id/rodadas', async (req, res) => {
	const campanhaId = Number(req.params.id);
	const { dataReferencia, k } = req.body || {};

	if (!campanhaId || Number.isNaN(campanhaId)) {
		return res.status(400).json({ message: 'campanhaId inválido.' });
	}

	try {
		const result = await gerarRodadaAvaliacao(campanhaId, dataReferencia, { k });
		res.status(201).json(result);
	} catch (err) {
		console.error('Erro ao gerar rodada de avaliacao:', err);
		res.status(500).json({ message: err.message || 'Erro ao gerar rodada de avaliacao.' });
	}
});

// Listar rodadas de uma campanha
// GET /campanhas/:id/rodadas
app.get('/campanhas/:id/rodadas', async (req, res) => {
	const campanhaId = Number(req.params.id);
	if (!campanhaId || Number.isNaN(campanhaId)) {
		return res.status(400).json({ message: 'campanhaId inválido.' });
	}

	try {
		const result = await query(
			`SELECT r.id,
			        r.numero_rodada,
			        r.data_referencia,
			        COUNT(c.id)::int AS total_convites
			 FROM rodadas_avaliacao r
			 LEFT JOIN convites_avaliacao c ON c.rodada_id = r.id
			 WHERE r.campanha_id = $1
			 GROUP BY r.id
			 ORDER BY r.numero_rodada`,
			[campanhaId]
		);
		res.json(result.rows);
	} catch (err) {
		console.error('Erro ao listar rodadas da campanha:', err);
		res.status(500).json({ message: 'Erro ao listar rodadas da campanha.' });
	}
});

// Listar quem está avaliando cada setor em uma rodada
// GET /rodadas/:id/por-setor
app.get('/rodadas/:id/por-setor', async (req, res) => {
	const rodadaId = Number(req.params.id);
	if (!rodadaId || Number.isNaN(rodadaId)) {
		return res.status(400).json({ message: 'rodadaId inválido.' });
	}

	try {
		const result = await query(
			`SELECT c.setor_avaliado_id AS setor_id,
			        s.nome AS setor_nome,
			        c.funcionario_id,
			        f.nome AS funcionario_nome,
			        c.status,
			        c.nota,
			        c.data_resposta
			 FROM convites_avaliacao c
			 JOIN setores s ON s.id = c.setor_avaliado_id
			 JOIN funcionarios f ON f.id = c.funcionario_id
			 WHERE c.rodada_id = $1
			 ORDER BY s.nome, f.nome`,
			[rodadaId]
		);

		const agrupado = {};
		for (const row of result.rows) {
			if (!agrupado[row.setor_id]) {
				agrupado[row.setor_id] = {
					setorId: row.setor_id,
					setorNome: row.setor_nome,
					avaliadores: [],
				};
			}
			agrupado[row.setor_id].avaliadores.push({
				funcionarioId: row.funcionario_id,
				funcionarioNome: row.funcionario_nome,
				status: row.status,
				nota: row.nota,
				dataResposta: row.data_resposta,
			});
		}

		res.json(Object.values(agrupado));
	} catch (err) {
		console.error('Erro ao listar avaliadores por setor:', err);
		res.status(500).json({ message: 'Erro ao listar avaliadores por setor.' });
	}
});

// Listar setores que cada funcionário está avaliando em uma rodada
// GET /rodadas/:id/por-funcionario
app.get('/rodadas/:id/por-funcionario', async (req, res) => {
	const rodadaId = Number(req.params.id);
	if (!rodadaId || Number.isNaN(rodadaId)) {
		return res.status(400).json({ message: 'rodadaId inválido.' });
	}

	try {
		const result = await query(
			`SELECT c.funcionario_id,
			        f.nome AS funcionario_nome,
			        c.setor_avaliado_id AS setor_id,
			        s.nome AS setor_nome,
			        c.status,
			        c.nota,
			        c.data_resposta
			 FROM convites_avaliacao c
			 JOIN setores s ON s.id = c.setor_avaliado_id
			 JOIN funcionarios f ON f.id = c.funcionario_id
			 WHERE c.rodada_id = $1
			 ORDER BY f.nome, s.nome`,
			[rodadaId]
		);

		const agrupado = {};
		for (const row of result.rows) {
			if (!agrupado[row.funcionario_id]) {
				agrupado[row.funcionario_id] = {
					funcionarioId: row.funcionario_id,
					funcionarioNome: row.funcionario_nome,
					setores: [],
				};
			}
			agrupado[row.funcionario_id].setores.push({
				setorId: row.setor_id,
				setorNome: row.setor_nome,
				status: row.status,
				nota: row.nota,
				dataResposta: row.data_resposta,
			});
		}

		res.json(Object.values(agrupado));
	} catch (err) {
		console.error('Erro ao listar setores por funcionario:', err);
		res.status(500).json({ message: 'Erro ao listar setores por funcionario.' });
	}
});

async function main() {
	const ok = await testConnection();
	if (!ok) {
		console.error('Falha ao testar conexão com PostgreSQL (NPS).');
		process.exit(1);
	}

	// Servir frontend estático somente depois de todas as rotas de API,
	// para evitar que respostas HTML sejam retornadas em endpoints JSON.
	app.use(express.static('public'));

	app.listen(PORT, () => {
		console.log(`Servidor NPS ouvindo na porta ${PORT}.`);
	});
}

main().catch((err) => {
	console.error('Erro ao iniciar aplicação:', err);
	process.exit(1);
});
