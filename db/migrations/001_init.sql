-- Script para criar as tabelas no banco PostgreSQL "NPS".
-- Execute este script conectado ao database NPS.

BEGIN;

CREATE TABLE cargos (
    id SERIAL PRIMARY KEY,
    nome TEXT NOT NULL,
    nivel TEXT
);

CREATE TABLE setores (
    id SERIAL PRIMARY KEY,
    nome TEXT NOT NULL,
    tipo TEXT NOT NULL,
    estrategia_priorizacao TEXT NOT NULL CHECK (estrategia_priorizacao IN ('ARVORE', 'CONTATOS', 'MISTO')),
    cooldown_dias_reavaliacao INTEGER NOT NULL DEFAULT 30,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE funcionarios (
    id SERIAL PRIMARY KEY,
    nome TEXT NOT NULL,
    matricula TEXT NOT NULL UNIQUE,
    cargo_id INTEGER NOT NULL REFERENCES cargos(id),
    setor_lotacao_id INTEGER NOT NULL REFERENCES setores(id),
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE canais_atendimento (
    id SERIAL PRIMARY KEY,
    nome TEXT NOT NULL
);

CREATE TABLE historico_interacoes (
    id SERIAL PRIMARY KEY,
    funcionario_id INTEGER NOT NULL REFERENCES funcionarios(id),
    setor_atendido_id INTEGER NOT NULL REFERENCES setores(id),
    canal_id INTEGER NOT NULL REFERENCES canais_atendimento(id),
    data_hora TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE relacionamento_cargo_setor (
    id SERIAL PRIMARY KEY,
    cargo_id INTEGER NOT NULL REFERENCES cargos(id),
    setor_origem_id INTEGER NOT NULL REFERENCES setores(id),
    setor_avaliado_id INTEGER NOT NULL REFERENCES setores(id),
    grau_proximidade NUMERIC(5,2) NOT NULL,
    CONSTRAINT uq_relacionamento UNIQUE (cargo_id, setor_origem_id, setor_avaliado_id)
);

CREATE TABLE pesos_amostragem (
    id SERIAL PRIMARY KEY,
    funcionario_id INTEGER NOT NULL REFERENCES funcionarios(id),
    setor_avaliado_id INTEGER NOT NULL REFERENCES setores(id),
    peso_base NUMERIC(10,4) NOT NULL,
    peso_ajustado NUMERIC(10,4) NOT NULL,
    ultima_atualizacao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_peso_func_setor UNIQUE (funcionario_id, setor_avaliado_id)
);

CREATE TABLE campanhas_avaliacao (
    id SERIAL PRIMARY KEY,
    nome TEXT NOT NULL,
    data_inicio DATE NOT NULL,
    data_fim DATE NOT NULL,
    periodicidade TEXT NOT NULL
);

CREATE TABLE rodadas_avaliacao (
    id SERIAL PRIMARY KEY,
    campanha_id INTEGER NOT NULL REFERENCES campanhas_avaliacao(id),
    numero_rodada INTEGER NOT NULL,
    data_referencia DATE NOT NULL,
    CONSTRAINT uq_rodada_campanha UNIQUE (campanha_id, numero_rodada)
);

CREATE TABLE convites_avaliacao (
    id SERIAL PRIMARY KEY,
    rodada_id INTEGER NOT NULL REFERENCES rodadas_avaliacao(id),
    funcionario_id INTEGER NOT NULL REFERENCES funcionarios(id),
    setor_avaliado_id INTEGER NOT NULL REFERENCES setores(id),
    status TEXT NOT NULL DEFAULT 'PENDENTE',
    nota INTEGER,
    data_resposta TIMESTAMPTZ,
    comentario_texto TEXT,
    CONSTRAINT uq_convite_unico UNIQUE (rodada_id, funcionario_id, setor_avaliado_id)
);

COMMIT;
