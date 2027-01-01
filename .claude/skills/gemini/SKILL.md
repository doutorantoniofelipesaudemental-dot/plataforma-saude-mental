---
name: gemini
description: Skill do Gemini para vídeos (ordem 42, 31/12/2026). Dois comandos, usando só a API oficial do Google (SDK @google/genai) e o modelo Flash. /gemini-referencia analisa um vídeo público de referência (estilo, ritmo, ganchos); /gemini-revisor confere um vídeo final com som antes do OK do chat. Usar quando o Dr. pedir análise de referência ou revisão de vídeo pelo Gemini.
---

# Gemini para vídeos

Ordem do Dr. (31/12/2026, decisão 42). O Gemini NÃO substitui nenhuma das 3 aprovações (roteiro, render e chat) nem a tripla checagem.

## Regras fixas
- **Chave:** só a variável de ambiente `GEMINI_API_KEY`. Nunca ler, imprimir ou registrar o valor. O SDK lê a variável sozinho; não passar a chave por argumento.
- **Se a chave não existir ou não servir para a API:** parar, não tentar outro caminho, e avisar o Dr. por rascunho no Gmail com assunto `DECISAO DO DR.` pedindo a chave no Google AI Studio.
- **Modelo:** Flash (o mais barato). Nunca Pro sem ordem do Dr.
- **Privacidade:** enviar ao Gemini SOMENTE vídeos públicos ou que serão publicados. Nunca dado de paciente, documento interno ou segredo. Nada de áudio ou vídeo de pessoa identificável sem consentimento.
- **Custo:** respeitar o teto de US$ 10 por semana somando todos os serviços pagos (ordem 12). Registrar no HANDOFF o uso de cada chamada (comando, arquivo, duração, custo estimado).
- **Saída:** o resultado fica em arquivo; o chat lê o arquivo, não o terminal.

## Código base (SDK oficial `@google/genai`)

```javascript
import { GoogleGenAI, createPartFromUri, createUserContent } from '@google/genai';
// A chave vem da variável GEMINI_API_KEY (o SDK lê sozinho).
const ai = new GoogleGenAI({});

const arquivo = await ai.files.upload({ file: caminhoDoVideo, config: { mimeType: 'video/mp4' } });
// Aguardar o processamento do vídeo antes de usar (estado PROCESSING -> ACTIVE).
let info = await ai.files.get({ name: arquivo.name });
while (info.state === 'PROCESSING') {
  await new Promise((r) => setTimeout(r, 5000));
  info = await ai.files.get({ name: arquivo.name });
}
if (info.state === 'FAILED') throw new Error('Processamento do vídeo falhou');

const resposta = await ai.models.generateContent({
  model: 'gemini-3.5-flash-lite',
  contents: createUserContent([createPartFromUri(info.uri, info.mimeType), promptDoComando]),
});
console.log(resposta.text);
await ai.files.delete({ name: arquivo.name }); // apagar depois do uso
```

## /gemini-referencia [link público do YouTube ou arquivo]
- Entrega em `PARA-O-DR/REFERENCIAS/<data>-<titulo>.md`.
- Conteúdo: resumo, formato, duração, ritmo, ganchos (abertura e final), técnicas de animação, câmera, som e legenda, e o que serve para as nossas séries.
- **Só análise de estilo.** Proibido copiar falas, nomes, visuais, marcas ou roteiro.
- Pedir ao Gemini análise com som; não pedir transcrição integral.

## /gemini-revisor [vídeo final]
- Assiste COM SOM e lista: erros de fala, pronúncia, sincronia labial, texto na tela, legenda, orientação clínica (ordens 23 e 41) e cartão final (`Em crise: CVV 188 · SAMU 192 · Pronto Atendimento Psiquiátrico (onde houver)`).
- Resultado anexado ao relatório de conferência.
- **Não aprova.** A decisão continua com o conferidor, o chat e o Dr.

## Teste exigido
- Testar com 1 vídeo nosso (I1 v5 corrigida) e com 1 link de referência que o Dr. mandar. Entregar o resultado ao chat para conferir.
