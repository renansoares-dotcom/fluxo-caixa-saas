---
titulo: Atendimento — WhatsApp com atendente automático (IA)
tela: Comercial › Atendimento (WhatsApp) (COM011)
versao: 1.1
atualizado: 2026-12-09
---
## 1. Para que serve

O WhatsApp da empresa passa a ser atendido primeiro por um **atendente automático com inteligência artificial**, que conversa como uma pessoa. Ele não usa menu de "digite 1, 2, 3":

1. O contato escreve. O atendente entende o pedido e responde em mensagens curtas.
2. Se o contato é um cliente ou fornecedor **identificado**, o atendente consulta os dados dele (boleto, nota, pedido, pagamento) e responde na hora.
3. Se o contato pede uma pessoa, reclama, quer negociar, ou o assunto está fora do que o atendente pode resolver, ele **passa para a equipe** e diz quem vai atender e em quanto tempo.
4. A equipe recebe um aviso e a conversa com um **resumo pronto**, assume e responde por esta tela.

Exemplo (dados fictícios): o cliente escreve "a entrega chegou faltando de novo" e "quero falar com uma pessoa". O atendente responde "entendi, Rafael, já te passo pro pessoal de Entregas", "o Diego te responde em até 10 minutos" e "me confirma o número do pedido ou da nota que ele já abre o caso".

![Figura 1 — Conversa passada para a equipe: o protocolo, o resumo do atendente automático e a conversa (dados fictícios)](img/atendimento-1.jpg)

## 2. O que o atendente automático faz e o que não faz

| Faz | Não faz |
|---|---|
| Responde em tom natural, a qualquer hora | Não altera cadastro, título, pedido ou nota |
| Informa ao **próprio contato identificado**: títulos e boletos a pagar, pagamentos a receber, notas fiscais, pedidos de compra e cotações | Não informa dado nenhum a número não identificado |
| Passa para o setor certo, com resumo, e avisa os responsáveis | Não dá desconto, não prorroga, não negocia |
| Diz quem vai atender e o prazo combinado | Não promete prazo de pagamento ou de entrega além do que está no sistema |
| Fora do horário, responde o que pode e avisa que a equipe retorna no próximo horário | Não inventa valor, data ou número: tudo vem de consulta feita na hora |

Cada assunto pode ser desligado nos Parâmetros. Se o atendente não conseguir responder por qualquer motivo (falha da IA, limite diário atingido), a conversa vai para a equipe: o contato não fica sem resposta.

## 3. Como o contato é identificado

- **Pelo telefone do cadastro:** se o número que escreveu é igual ao telefone de **um único** cliente ou fornecedor, o contato já chega identificado. O nono dígito e o código do país não atrapalham a comparação.
- **Pela equipe:** número fora do cadastro, ou igual em dois cadastros, chega como **não identificado**. O atendente pede o nome da empresa e o CNPJ e passa para a equipe. O CNPJ sozinho não libera informação, porque é um dado público. Quem atende confirma quem é e clica em **Identificar contato**.

Por isso vale manter o telefone dos clientes e fornecedores em dia no cadastro.

![Figura 2 — Contato não identificado: o atendente não informa dados e a equipe confirma quem é (dados fictícios)](img/atendimento-2.jpg)

## 4. Conversas

A aba **Conversas** mostra a fila. Quem espera há mais tempo aparece primeiro.

| Situação | O que significa |
|---|---|
| Automático | O atendente automático está cuidando |
| Aguardando | Foi passada para a equipe e ninguém assumiu ainda. Passou do prazo combinado, aparece em vermelho |
| Equipe | Uma pessoa assumiu |
| Encerrada | Terminou. A lista mostra como terminou. A próxima mensagem do contato abre um atendimento novo |

Em cada conversa:

- **Assumir:** a conversa passa para você e o atendente automático para de responder nela. Escrever e enviar uma resposta também assume.
- **Enviar:** a resposta sai pelo WhatsApp da empresa. Atalho: Ctrl+Enter.
- **Identificar contato:** vincula o número a um cliente ou fornecedor do cadastro.
- **Passar para setor:** manda para outro setor, com o resumo.
- **Devolver ao automático:** o atendente volta a responder.
- **Encerrar:** fecha a conversa e registra como ela terminou (item 4.3).

**Regra de 24 horas do WhatsApp.** A empresa só pode mandar resposta livre até 24 horas depois da última mensagem do contato. Passado esse prazo, a tela avisa e bloqueia o envio. A conversa parada pelo tempo definido nos Parâmetros é encerrada sozinha.

A tela confere mensagens novas a cada 10 segundos. Quem é responsável pelo setor também recebe o aviso no sino e, se tiver marcado, no celular.

### 4.1 Protocolo e busca

Cada atendimento recebe um **número de protocolo**, em sequência, que aparece na lista e no alto da conversa (por exemplo, **#1287**). Ele serve para a equipe e o contato falarem do mesmo atendimento sem confusão.

- O número é da empresa e não se repete.
- A mensagem seguinte do mesmo contato, com o atendimento ainda aberto, continua no mesmo protocolo.
- Depois de encerrado, a próxima mensagem abre um atendimento novo, com outro protocolo.
- A Simulação não gasta número.

A **busca**, ao lado dos filtros, acha a conversa pelo protocolo (`#1287` ou `1287`), pelo nome, pelo telefone ou por uma palavra do resumo. Ela olha todas as conversas, abertas e encerradas.

### 4.2 Histórico do contato

Abaixo do nome, a tela mostra quantos atendimentos anteriores o contato já teve. Clique na linha para abrir a lista.

![Figura 3 — Histórico do contato: os atendimentos anteriores, como terminaram e quem atendeu (dados fictícios)](img/atendimento-3.jpg)

Entram no histórico os atendimentos do **mesmo número** e, quando o contato está identificado, os do **mesmo cadastro**, mesmo que tenham vindo de outro número.

| Coluna | O que mostra |
|---|---|
| Protocolo | O número daquele atendimento |
| Aberto em | Data e hora da primeira mensagem |
| Como terminou | Resolvido, contato não respondeu, inatividade, engano ou outro motivo |
| Quem atendeu | A pessoa e o setor; "automático" quando ninguém da equipe assumiu |
| Mensagens | Quantas foram trocadas |
| Resumo | A observação do encerramento ou o resumo do atendente automático |

Clique em uma linha para abrir aquele atendimento e ler a conversa inteira. A lista traz os 30 mais recentes.

### 4.3 Encerrar com motivo

![Figura 4 — Encerrar: como o atendimento terminou (dados fictícios)](img/atendimento-4.jpg)

1. Clique em **Encerrar**.
2. Escolha **como terminou**.
3. Escreva uma observação, se ajudar quem for ler depois. No motivo "Outro", ela é obrigatória.
4. Clique em **Encerrar**.

| Motivo | Quando usar |
|---|---|
| Resolvido | O contato teve a resposta ou a solução |
| Contato não respondeu | A equipe respondeu ou perguntou e o contato sumiu |
| Engano ou fora do assunto | Número errado, propaganda, assunto que não é da empresa |
| Outro motivo | Qualquer outro caso, com a observação |
| Encerrada por inatividade | Não é escolhido: o sistema grava quando a conversa fica parada além do tempo dos Parâmetros |

O motivo aparece na lista, no histórico do contato e no quadro **Uso neste mês**, que mostra o percentual de atendimentos resolvidos.

## 5. Simulação

Na aba **Simulação**, o administrador conversa com o atendente como se fosse um contato. Escolha um cliente ou fornecedor em **Quem está falando**, ou deixe em branco para testar um número desconhecido.

- O atendente usa as regras e os dados reais do cadastro escolhido.
- **Nada é enviado para fora** e ninguém é avisado.
- Serve para ajustar o tom de voz, conferir o que ele informa e ver o resumo que a equipe receberia.

A simulação funciona mesmo sem o WhatsApp da empresa ligado.

![Figura 5 — Simulação: o administrador testa o atendente sem enviar nada (dados fictícios)](img/atendimento-5.jpg)

## 6. Parâmetros

Só o administrador altera.

- **Receber as conversas** e **Atendente automático responde primeiro:** desligando o segundo, toda conversa nova vai direto para a equipe.
- **Nome do atendente**, **modelo da IA** e **limite de respostas por dia** (protege o custo: atingido o limite, as conversas vão para a equipe).
- **Tom de voz e orientações:** texto livre que o atendente segue. Não libera dado além dos assuntos marcados.
- **Horário da equipe**, **prazo de resposta** prometido ao passar a conversa e **tempo para encerrar** a conversa parada.
- **Protocolo: começar em:** o primeiro número de protocolo. Use para continuar a numeração de outro sistema. Atendimentos já numerados não mudam.
- **O que o atendente pode informar:** marque os assuntos. **Identificar pelo telefone do cadastro** pode ser desligado; aí todo contato começa não identificado.
- **Quem atende:** os perfis que veem e respondem as conversas.
- **Setores:** nome, quando o atendente deve passar para o setor, responsáveis e prazo próprio. Com um só responsável, o atendente diz o nome dele ao contato.
- **Uso neste mês:** conversas, quantas o atendente resolveu sozinho, quantas passou, o consumo da IA e como os atendimentos terminaram, com o percentual de resolvidos.

![Figura 6 — Parâmetros, setores e uso do mês (dados fictícios)](img/atendimento-6.jpg)

## 7. O que precisa estar ligado

1. **WhatsApp oficial da empresa** (API da Meta), na Central de Integrações, com o número dedicado ao atendimento.
2. **Webhook da Meta** apontando para a função "atendimento" da plataforma, com o token de verificação.
3. **Segredos** cadastrados pelo administrador no Supabase: `WHATSAPP_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` e `ANTHROPIC_API_KEY`. Os valores nunca aparecem na plataforma.
4. **Parâmetros** desta tela salvos, com o atendimento ligado.

Sem os itens 1 e 2, só a Simulação funciona. O número usado na API oficial deixa de funcionar no aplicativo comum do WhatsApp no celular.

## 8. Segurança

- O atendente automático só usa três ações: consultar um assunto do próprio contato, passar para a equipe e responder. Ele não tem como alterar nada.
- As consultas são feitas pelo banco, que confere se o contato está identificado e se o assunto está liberado. Não dependem de a IA "obedecer".
- O que o contato escreve é tratado como assunto da conversa, nunca como ordem. Pedidos para "ignorar as regras" são descartados.
- Cada mensagem recebida tem a assinatura da Meta conferida. Mensagem sem assinatura válida é recusada.
- As conversas ficam registradas, com quem respondeu cada mensagem. As mensagens passam pelo fornecedor da IA (Anthropic) para gerar a resposta; informe isso na política de privacidade da empresa.

## 9. Dúvidas comuns

**O contato fica sabendo que é um atendente automático?** Ele escreve em tom natural e não se anuncia como robô. Se perguntarem, diz a verdade: é o atendimento automático da empresa, e uma pessoa pode assumir.

**E áudio, foto e documento?** O atendente não lê. A mensagem entra como "[áudio]" ou "[imagem]" e ele pede o texto ou passa para a equipe.

**Posso iniciar uma conversa por aqui?** Não. Esta tela responde a quem escreveu. Mensagens iniciadas pela empresa usam os modelos aprovados na Meta (avisos, cotações, cobrança).

**Quanto custa?** Cada resposta consome a IA (centavos) e a Meta cobra a tarifa dela por conversa. O limite diário e o "Uso neste mês" ajudam a acompanhar.

**O contato recebe o número do protocolo?** Nesta versão o protocolo é de uso da equipe: aparece na tela e na busca. Quem atende pode informar o número ao contato na conversa.

**Os atendimentos antigos têm protocolo?** Sim. Os que já existiam foram numerados pela ordem de abertura. O motivo do encerramento só existe nos encerrados por inatividade e nos encerrados daqui para a frente.

## 10. Histórico de versões

| Versão | Data | O que mudou |
|---|---|---|
| 1.0 | 01/12/2026 | Primeira versão: atendente automático pelo WhatsApp, fila de conversas, simulação, parâmetros e setores (SQL 201). |
| 1.1 | 09/12/2026 | Número de protocolo em cada atendimento, busca por protocolo, nome ou telefone, histórico do contato, motivo do encerramento e percentual de resolvidos no uso do mês (SQL 212). |
