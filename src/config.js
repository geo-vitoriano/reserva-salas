// Configuração que vem do ambiente. Segredo nunca fica no código: o valor real vai no .env
// (fora do git) ou nas variáveis do sistema/CI. Os nomes esperados estão em .env.exemplo.
export const CHAVE = process.env.ANTHROPIC_API_KEY;
