---
titulo: Análise de Problemas — Pareto, Ishikawa, 5 Porquês e 5W2H
tela: Painéis › Análise de Problemas (PAI013)
versao: 1.5
atualizado: 2026-12-02
---
## 1. Para que serve

Reúne, em um só lugar e para qualquer área da empresa, as quatro ferramentas clássicas de solução de problemas:

| Ferramenta | Pergunta que responde | O que a plataforma faz |
|---|---|---|
| **Pareto** | O que resolver primeiro? | Monta o gráfico com o dado que a plataforma já tem (paradas, refugos, falhas, não conformidades, devoluções, títulos vencidos) ou com uma lista digitada, e destaca os poucos itens que respondem pela maior parte |
| **Ishikawa** | Por que isso acontece? | Organiza as causas por categoria no diagrama de espinha de peixe e marca as mais prováveis |
| **5 Porquês** | Qual é a causa raiz? | Guarda a sequência de perguntas de cada causa provável até a causa que a empresa pode eliminar |
| **5W2H** | O que será feito para resolver? | Plano de ação com o quê, por quê, onde, quando, quem, como e quanto; avisa o responsável, cobra o atraso e acompanha o custo |

As quatro ficam ligadas a um **problema**. O problema só é encerrado depois que as ações foram concluídas e alguém conferiu se elas resolveram.

## 2. Quem tem acesso

| Perfil | O que faz |
|---|---|
| Administrador e Diretor | Tudo: parâmetros, abrir, analisar, encerrar, cancelar e reabrir qualquer problema |
| Financeiro, Compras, Vendas e Produção | Abrem problemas, preenchem as análises, incluem ações e comentam. Encerram e cancelam os problemas que conduzem |
| Leitura | Consulta |
| Motorista e Colaborador (portais) | Sem acesso |

**Quem conduz um problema** é o responsável por ele, quem o abriu, o administrador ou o diretor. Só quem conduz troca o responsável, cancela ações, encerra e cancela o problema.

A situação de uma ação é alterada pelo **responsável pela ação** ou por quem conduz o problema.

A fonte **Títulos a receber vencidos** do Pareto só aparece para Administrador, Financeiro e Diretor.

## 3. Parâmetros

![Figura 1 — Parâmetros: categorias gerais e modelos do Ishikawa por área, áreas, avisos de prazo e regras para encerrar (dados fictícios)](img/analise-problemas-10.jpg)

Aba **Parâmetros**, visível para Administrador e Diretor. A tela funciona sem nenhum ajuste, com os padrões abaixo.

| Parâmetro | Padrão | Para que serve |
|---|---|---|
| Categorias gerais do Ishikawa | Método, Máquina, Mão de obra, Material, Medida, Meio ambiente | As espinhas do diagrama das áreas que não têm modelo próprio. De 3 a 10 |
| Modelos do Ishikawa por área | Financeiro, Fiscal, Comercial, Compras e RH: Processo, Pessoas, Sistema, Informação e documentos, Regras e políticas, Terceiros | Categorias próprias de cada área. Uma área por linha, no formato `Área: categoria; categoria; categoria`, de 3 a 10. Apague a linha para a área voltar às categorias gerais |
| Áreas | Produção, Qualidade, Manutenção, Logística, Comercial, Compras, Financeiro, Fiscal, RH, Outra | Classificam e filtram os problemas |
| Lembrar o responsável antes do prazo | 2 dias | Aviso ao responsável pela ação |
| Cobrar a ação atrasada | Ligado | Aviso no dia seguinte ao prazo e depois toda segunda-feira |
| Corte do Pareto | 80% | Percentual acumulado que define os itens prioritários |
| Só encerrar com a causa raiz registrada | Ligado | Trava do encerramento |
| Só encerrar com ao menos uma ação concluída | Ligado | Trava do encerramento |
| Só encerrar com a eficácia verificada | Ligado | Trava do encerramento |

## 4. Visão geral da tela

![Figura 2 — Análise de Problemas: indicadores e a lista com as ferramentas usadas e o andamento do plano de cada problema (dados fictícios)](img/analise-problemas-1.jpg)

No alto ficam cinco indicadores. Clicar em um deles filtra a lista:

- **Problemas em aberto**, com quantos são de gravidade alta ou crítica;
- **Sem plano de ação**: problema aberto sem nenhuma ação;
- **Ações atrasadas**, com o total em aberto e quantas vencem em 7 dias;
- **Aguardando eficácia**: ações concluídas, falta conferir o resultado;
- **Encerrados**, com o tempo médio para resolver.

Abaixo, quatro abas: **Problemas**, **Plano de ação**, **Pareto** e **Parâmetros**.

Na lista de problemas:

- a coluna **Ferramentas** mostra quatro pontos, na ordem Pareto, Ishikawa, 5 Porquês e 5W2H. Ponto verde é ferramenta concluída;
- a coluna **Plano de ação** mostra a barra de andamento e as ações atrasadas;
- o prazo vencido aparece em vermelho.

Para abrir um problema, clique em **Novo problema** e informe:

1. **Qual é o problema**: o fato, com número quando houver. "12% dos pedidos de outubro foram entregues com atraso" é melhor do que "problemas na entrega".
2. A descrição, a área, a gravidade e o prazo para resolver.
3. O **responsável por conduzir**. Se for outra pessoa, ela é avisada.

O problema também nasce de outros pontos da plataforma:

| De onde | Como |
|---|---|
| Aba Pareto | Botão **Abrir problema** ao lado do item. O gráfico vai junto |
| Não conformidade (Qualidade) | Botão **Analisar o problema** na ficha da RNC. Os 5 porquês e a causa já registrados na RNC vão junto |
| Ordem de manutenção | Botão **Analisar o problema** na ficha da OS. A causa informada na OS vai junto |

Se a RNC ou a OS já tem um problema aberto, o botão leva direto a ele, em vez de abrir outro.

## 5. A ficha do problema

Clique em um problema para abrir a ficha. Os quatro quadros do alto são o roteiro: o número vira um sinal verde quando a ferramenta está concluída. Clique no quadro para trabalhar naquela ferramenta.

A ordem é uma sugestão. O Pareto é opcional, e um problema simples pode ir direto ao plano de ação.

### 5.1 Pareto: o que resolver primeiro

![Figura 3 — Pareto guardado no problema: os motivos de refugo, com os itens prioritários em destaque (dados fictícios)](img/analise-problemas-2.jpg)

Use quando o problema tem várias ocorrências (motivos, defeitos, clientes) e é preciso escolher onde atacar.

1. Escolha **Dado da plataforma** ou **Digitar a lista**.
2. No dado da plataforma, escolha o que medir e o período, e clique em **Montar o Pareto**.
3. Na lista digitada, informe o que está sendo medido, a unidade e os itens com os valores.
4. Clique em **Guardar este Pareto no problema**. O gráfico fica registrado como estava naquele dia.

Como ler:

- as colunas vão do maior para o menor; a linha é o percentual acumulado;
- as colunas em destaque são os **itens prioritários**: os que, somados, chegam ao corte (80% por padrão);
- a frase abaixo do gráfico resume: quantos itens respondem por quanto do total.

O que cada fonte mede:

| Fonte | Medida |
|---|---|
| Paradas de máquina | Horas paradas por motivo (paradas planejadas ficam de fora) |
| Refugos | Quilos de refugo por motivo |
| Falhas de manutenção | Ordens corretivas por tipo de falha |
| Não conformidades por produto | Quantidade de RNC por produto |
| Custo da não qualidade | Custo das RNC por origem |
| Devoluções de clientes | Valor das notas de devolução por cliente |
| Entregas fora do prazo | Entregas a clientes acima do prazo da Logística (dias entre a emissão da nota e a entrega), por cliente |
| Ocorrências de entrega | Ocorrências registradas nas entregas, por tipo (cliente ausente, recusa, avaria, endereço errado e outras) |
| Pedidos de compra atrasados | Pedidos recebidos depois da data prevista, ou vencidos e ainda não recebidos, por fornecedor |
| Títulos a receber vencidos | Valor vencido e em aberto por cliente |

O prazo das entregas é o parâmetro "dias de atraso" da Logística, o mesmo usado no Painel da Diretoria.

### 5.2 Ishikawa: por que isso acontece

![Figura 4 — Ishikawa: o diagrama do problema e as causas por categoria, com as prováveis marcadas (dados fictícios)](img/analise-problemas-3.jpg)

As categorias dependem da **área do problema**. Produção, Qualidade, Manutenção e Logística usam as categorias gerais (os 6M). Financeiro, Fiscal, Comercial, Compras e RH usam o modelo administrativo, porque um erro de cobrança ou de nota fiscal não se explica por máquina e material:

| Categoria do modelo administrativo | O que procurar |
|---|---|
| Processo | Etapa que falta, conferência feita tarde, retrabalho |
| Pessoas | Treinamento, sobrecarga, falta de substituto |
| Sistema | Cadastro errado, tabela desatualizada, falta de trava |
| Informação e documentos | Dado que não chega, documento incompleto, combinado só por telefone |
| Regras e políticas | Alçada, prazo, regra fiscal ou contratual |
| Terceiros | Cliente, fornecedor, transportadora, banco, contabilidade |

![Figura 5 — Ishikawa de um problema fiscal, com as categorias do modelo administrativo (dados fictícios)](img/analise-problemas-12.jpg)

Os dois modelos são ajustados nos Parâmetros (seção 3).

1. Em cada categoria, digite uma causa possível e aperte **Enter**. Liste tudo o que a equipe lembrar, sem julgar ainda.
2. Marque a caixa das causas **mais prováveis**. Elas ficam em destaque no diagrama.
3. Use o **×** para remover uma causa.

Cada alteração é gravada na hora, e o diagrama é redesenhado.

As causas prováveis seguem para os 5 Porquês.

### 5.3 5 Porquês: até a causa raiz

![Figura 6 — 5 Porquês: uma cadeia por causa provável e a causa raiz (dados fictícios)](img/analise-problemas-4.jpg)

1. Clique no botão de uma **causa provável sem análise** (ou em **Nova cadeia de porquês**).
2. Responda "por quê?" em sequência. A cada resposta salva, aparece o campo da próxima. Cabem até sete.
3. Pare quando a resposta deixar de ser consequência de outra coisa e for algo que a empresa pode mudar: um processo, um padrão, uma decisão.
4. Escreva a **conclusão** da cadeia e clique em **Salvar cadeia**.
5. Clique em **Usar como causa raiz** na cadeia que chegou à causa principal, ou escreva a causa raiz no campo de baixo.

Dica: se a resposta for uma pessoa ("o operador errou"), pergunte mais uma vez. Quase sempre há um método, um treinamento ou um controle que faltou.

### 5.4 5W2H: o plano de ação

![Figura 7 — 5W2H: o plano de ação com responsável, prazo, custo e situação de cada ação (dados fictícios)](img/analise-problemas-5.jpg)

Clique em **Nova ação** e responda às sete perguntas:

| Pergunta | Campo | Exemplo |
|---|---|---|
| Tipo | Tipo da ação | Corretiva (elimina a causa do que já aconteceu), Preventiva (evita que volte a acontecer) ou Compensação (seção 5.6) |
| What | O que será feito | Fabricar o gabarito de centralização do anel |
| Why | Por que será feito | Garantir a mesma folga em toda a volta |
| Where | Onde | Ferramentaria |
| When | Início e prazo | 10/11 a 16/11 |
| Who | Quem | Um usuário da plataforma, ou o nome de alguém de fora |
| How | Como será feito | Usinar em alumínio conforme o desenho do fabricante |
| How much | Quanto custa | R$ 1.800,00 |

![Figura 8 — Nova ação: as sete perguntas do 5W2H (dados fictícios)](img/analise-problemas-6.jpg)

- O prazo e o responsável são obrigatórios.
- O responsável que é usuário da plataforma **recebe aviso**. Quem é de fora não recebe.
- A linha mostra "Falta no 5W2H" quando alguma das sete perguntas ficou sem resposta.

Andamento de cada ação:

| Botão | Quem usa | Efeito |
|---|---|---|
| **Iniciar** | Responsável pela ação ou quem conduz | Ação em andamento |
| **Andamento** | Quem participa | Registra o que foi feito, com a data e um documento opcional (seção 5.7) |
| **Compensação** | Responsável pela ação ou quem conduz | Só nas ações de compensação: atualiza o valor compensado e o documento (seção 5.6) |
| **Concluir** | Responsável pela ação ou quem conduz | Pede a data, a evidência do que foi feito e o custo real. Aceita foto ou documento da evidência |
| **Editar** | Quem participa | Altera a ação em aberto. Mudança de prazo fica no diário |
| **Cancelar** | Quem conduz | Pede o motivo |
| **Reabrir** | Quem conduz | Ação concluída ou cancelada volta para pendente |

A barra no alto mostra quantas ações foram concluídas, quantas estão atrasadas e o custo previsto e real.

Quando a última ação é concluída, o problema passa para **Verificar eficácia**, e quem conduz é avisado.

### 5.5 Documentos de cada análise e anexos

Cada análise guarda os seus documentos. No fim das abas **Pareto**, **Ishikawa**, **5 Porquês**, **5W2H** e **Eficácia e encerramento** há o quadro **Documentos desta análise**:

![Figura 9 — Documentos desta análise: os arquivos anexados no Ishikawa, com a descrição de cada um (dados fictícios)](img/analise-problemas-14.jpg)

1. Escolha um ou mais arquivos: imagem, PDF, planilha, documento ou texto, até 10 MB cada.
2. Escreva uma **descrição** curta, se quiser (por exemplo, "CT-e 4780" ou "extrato do pagamento").
3. Clique em **Anexar**. O arquivo fica ligado à análise que está aberta.

| Análise | Exemplos do que anexar |
|---|---|
| Pareto | A planilha ou o relatório de onde saíram os números |
| Ishikawa | Foto do defeito, documento fiscal com erro, mensagem do cliente |
| 5 Porquês | Procedimento vigente, registro que comprova a causa |
| 5W2H | Orçamento, acordo assinado, evidência de cada ação |
| Eficácia | Relatório ou indicador que comprova o resultado |

A aba **Anexos** reúne **todos** os documentos do problema, de todas as análises:

![Figura 10 — Anexos do problema: fotos e documentos, ligados ao problema ou a uma ação do plano (dados fictícios)](img/analise-problemas-11.jpg)

- Em **Ligado a**, escolha no envio se o arquivo é do problema em geral, de uma análise ou de uma ação do plano.
- Na lista, a coluna **Ligado a** permite mudar o anexo de análise depois de enviado (quem enviou ou quem conduz).
- A evidência de uma ação fica sempre no 5W2H. Na conclusão de uma ação, o arquivo escolhido já entra ligado a ela, e a linha da ação mostra quantos anexos de evidência tem.
- Clique no nome do arquivo para abrir.
- **Excluir**: quem enviou ou quem conduz o problema, enquanto o problema está aberto. Depois de encerrado, os anexos ficam preservados.
- Cada inclusão, mudança e exclusão fica registrada no diário. O limite é de 40 anexos por problema, somando todas as análises.
- O relatório da ficha lista os anexos com a descrição e a análise de cada um.

### 5.6 Compensação de valores

Use o tipo **Compensação** quando o problema deixou uma diferença em dinheiro que será acertada em um documento futuro. Exemplo: um CT-e emitido acima do frete combinado, que não pode mais ser cancelado, e cuja diferença será abatida nos próximos CT-e.

![Figura 11 — Ação de compensação: o valor a compensar, o que já foi compensado e o que falta (dados fictícios)](img/analise-problemas-13.jpg)

1. Em **Nova ação**, escolha o tipo **Compensação** e informe o **valor a compensar**. O documento que compensa pode ficar para depois.
2. A cada documento emitido com o abatimento, clique em **Compensação** na linha da ação e atualize o **valor já compensado** e os **documentos** (por exemplo, "CT-e 4821; CT-e 4850"). O botão continua disponível depois de a ação ser concluída, porque a compensação pode sair em mais de um documento.
3. Ao **Concluir** a ação, a tela pede também o valor compensado e o documento.

A linha da ação e a barra do plano mostram **quanto falta compensar**. O diário do problema registra cada alteração de valor.

| Situação | O que aparece |
|---|---|
| Compensado menor que o valor a compensar | "falta R$ …" em destaque |
| Compensado igual ou maior | "compensado por inteiro" |
| Ação cancelada | Sai da soma |

Atenção: a plataforma **registra e acompanha** a compensação. Ela não emite, não altera e não lança documento fiscal nem contábil. Combine com a contabilidade a forma correta de documentar o acerto antes de emitir o documento com valor menor.

### 5.7 Diário de andamento das ações

Use o botão **Andamento**, na linha da ação, para registrar o que vai sendo feito até a ação ficar pronta: a ligação, a reunião, o documento emitido, a resposta que chegou.

![Figura 12 — Diário de andamento: os registros na linha da ação, com a data, o que foi feito e quem registrou (dados fictícios)](img/analise-problemas-15.jpg)

1. Clique em **Andamento**.
2. Confira a **data do que foi feito**. Ela vem com o dia de hoje e aceita um dia passado, desde a abertura do problema.
3. Escreva **o que foi feito** (até 2.000 letras).
4. Se houver, anexe o **documento**. Ele entra como evidência da ação.
5. Clique em **Registrar**.

![Figura 13 — Registrar andamento: a data do que foi feito, a descrição e um documento opcional (dados fictícios)](img/analise-problemas-16.jpg)

- A linha da ação mostra os dois registros mais recentes; **ver os outros** abre os demais.
- A ação **pendente** passa para **em andamento** no primeiro registro.
- O responsável pelo problema e o responsável pela ação recebem aviso.
- Qualquer participante registra. Só quem escreveu ou quem conduz o problema exclui um registro (o **×** ao lado), e a exclusão fica no diário do problema.
- O relatório da ficha e o do Plano de ação trazem o **Diário de andamento das ações**, em ordem de data.
- Com o problema encerrado, o andamento fica preservado e não aceita registro novo.

Diferença para a aba **Diário**: o Diário é do problema inteiro, com os comentários da equipe e tudo o que a plataforma anota sozinha. O andamento pertence a uma ação e tem a data em que a coisa aconteceu.

## 6. Verificar a eficácia e encerrar

![Figura 14 — Verificar a eficácia e encerrar o problema (dados fictícios)](img/analise-problemas-7.jpg)

Aba **Eficácia e encerramento** da ficha.

1. A tela lista o que ainda impede o encerramento: ação em aberto, causa raiz não registrada ou nenhuma ação concluída.
2. Com o plano concluído, confira se o problema deixou de acontecer. Vale olhar de novo o indicador que mostrou o problema.
3. Responda **As ações resolveram o problema?** e escreva o que foi verificado.
4. Clique em **Registrar e encerrar**.

| Resposta | O que acontece |
|---|---|
| Sim, as ações foram eficazes | O problema é encerrado |
| Não: o problema continua | O problema **volta para a análise**, com o registro do que foi verificado. Revise as causas e inclua novas ações |

O administrador e o diretor podem **reabrir** um problema encerrado ou cancelado, informando o motivo.

**Gerar relatório**, no alto da ficha, gera o relatório do problema com o Pareto, o Ishikawa, os 5 Porquês, o plano 5W2H, a eficácia e a lista de anexos.

A aba **Diário** guarda os comentários da equipe e tudo o que a plataforma registrou: abertura, ações incluídas, mudanças de prazo, conclusões e a verificação.

## 7. Plano de ação de todos os problemas

![Figura 15 — Plano de ação de todos os problemas, com as ações atrasadas (dados fictícios)](img/analise-problemas-8.jpg)

A aba **Plano de ação** junta as ações de todos os problemas em aberto.

| Filtro | O que mostra |
|---|---|
| Minhas ações | As ações em aberto sob a sua responsabilidade |
| Atrasadas | As ações com o prazo vencido |
| Todas em aberto | Todas as ações pendentes ou em andamento |
| Concluídas | O que já foi feito |

Os botões são os mesmos da ficha. O número do problema leva à ficha dele.

## 8. Pareto fora de um problema

![Figura 16 — Pareto com o dado da plataforma: horas de máquina parada por motivo (dados fictícios)](img/analise-problemas-9.jpg)

A aba **Pareto** serve para descobrir onde está a maior perda antes de abrir qualquer problema.

1. Escolha a fonte e o período, ou digite a lista, e clique em **Montar o Pareto**.
2. Clique em **Abrir problema** ao lado do item que será tratado.

O problema é aberto com o título sugerido, a área da fonte e o gráfico guardado, tendo aquele item como foco.

O **Painel da Diretoria** mostra o resumo da Análise de Problemas com a situação do dia: problemas em aberto, ações atrasadas, problemas sem plano, aguardando eficácia e encerrados. O quadro aparece quando a empresa tem ao menos um problema registrado, e leva a esta tela.

## 9. Relatórios

Cada aba tem o botão **Gerar relatório**, que abre o PDF no padrão da plataforma. O relatório traz **o que está na tela**, com o filtro escolhido, e os filtros saem impressos no cabeçalho.

| Onde | O que o relatório traz |
|---|---|
| Aba **Problemas** | Resumo (em aberto, graves, vencidos, sem plano, aguardando eficácia, encerrados, ações atrasadas, tempo médio e custo), a lista dos problemas com a causa raiz e o andamento das ações, e a contagem por área e por gravidade |
| Aba **Plano de ação** | Resumo, o plano 5W2H de todas as ações do filtro, com o tipo e os dias de atraso, o **diário de andamento das ações**, a **compensação de valores** (a compensar, compensado e o que falta, por ação) e o total por responsável |
| Aba **Pareto** | O que foi medido, o gráfico, a frase de leitura e a tabela dos itens com os prioritários |
| **Ficha do problema** | O problema completo: identificação, Pareto, Ishikawa, 5 Porquês, plano 5W2H, eficácia, anexos e campos de assinatura |

Exemplos de uso: filtre **Em aberto** e uma área para a reunião do setor; use **Atrasadas** no Plano de ação para cobrar os responsáveis; monte o Pareto do mês e leve o gráfico para a diretoria.

## 10. Avisos

Os avisos chegam no sino da plataforma e, conforme a configuração de cada usuário em **Meus avisos**, por e-mail, WhatsApp ou no celular (tipo "Análise de problemas").

| Quando | Quem recebe |
|---|---|
| Problema aberto ou passado para outra pessoa | O responsável pelo problema |
| Ação incluída ou passada para outra pessoa | O responsável pela ação |
| Faltam os dias do parâmetro para o prazo (2 por padrão) | O responsável pela ação |
| Ação atrasada: no dia seguinte ao prazo e depois toda segunda-feira | O responsável pela ação e o responsável pelo problema |
| Todas as ações concluídas | Quem conduz o problema |
| Comentário no diário | O responsável pelo problema e quem abriu |

Quem faz a alteração não recebe o aviso da própria alteração. Os avisos de prazo saem uma vez por dia, de manhã.

## 11. Regras e travas

- Problema **encerrado** ou **cancelado** não aceita alteração nem ação nova. É preciso reabrir.
- Ação **concluída** ou **cancelada** não é alterada. É preciso reabrir a ação.
- Cancelar o problema cancela as ações em aberto.
- O encerramento respeita os três parâmetros: causa raiz, ação concluída e eficácia.
- A numeração dos problemas é sequencial por empresa e não é reaproveitada.
- O Pareto guardado no problema não muda quando os dados da plataforma mudam: é o retrato do dia.
- Cada empresa só vê os seus problemas.

## 12. Perguntas frequentes

**Preciso usar as quatro ferramentas em todo problema?**
Não. O Pareto é opcional. Para encerrar, o padrão exige a causa raiz, ao menos uma ação concluída e a eficácia. Os três podem ser desligados nos Parâmetros.

**O Pareto veio vazio.**
Não há registro daquela fonte no período. Aumente o período, escolha outra fonte ou digite a lista.

**Não vejo "Títulos a receber vencidos" no Pareto.**
Essa fonte é do financeiro e só aparece para Administrador, Financeiro e Diretor.

**O responsável pela ação é de fora da empresa.**
Deixe "Quem (usuário da plataforma)" sem escolha e escreva o nome no campo ao lado. Ele não recebe aviso; quem conduz o problema acompanha o prazo.

**As ações foram feitas, mas o problema voltou.**
Na verificação, responda que as ações não foram eficazes. O problema volta para a análise com o histórico preservado.

**Qual a diferença para os 5 porquês da RNC?**
A RNC da Qualidade trata o material não conforme e continua com os seus 5 porquês. Use **Analisar o problema** na RNC quando o caso pedir o Ishikawa e um plano de ação com vários responsáveis. O que já foi escrito na RNC vai para o problema; o que for escrito depois no problema não volta para a RNC.

**Como registro o que vou fazendo em uma ação?**
Pelo botão **Andamento**, na linha da ação (seção 5.7). Cada registro tem a data do fato e sai no relatório.

**Onde anexo o documento que comprova a análise?**
Na própria aba da análise, no quadro **Documentos desta análise**. A aba Anexos mostra tudo junto.

**Não consigo enviar um arquivo.**
Confira o tamanho (até 10 MB) e o tipo: imagem, PDF, planilha .xlsx, documento .docx, .csv ou .txt. Problema cancelado não recebe anexo.

**O problema é do financeiro ou do fiscal. As categorias de produção não servem.**
Escolha a área certa no problema. Financeiro, Fiscal, Comercial, Compras e RH já usam o modelo administrativo. Para outra área, inclua uma linha em "Modelos do Ishikawa por área", nos Parâmetros.

**Um documento saiu com valor errado e não pode ser cancelado. Como registro o acerto?**
Abra o problema na área Fiscal ou Financeiro e inclua uma ação do tipo **Compensação** com o valor da diferença. A cada documento que abater a diferença, atualize o valor compensado (seção 5.6).

**Mudei a área de um problema que já tinha causas no Ishikawa.**
As causas continuam no problema. As categorias que não existem no modelo da nova área aparecem no fim.

**Posso mudar as categorias do Ishikawa?**
Sim, nos Parâmetros. As causas já lançadas em uma categoria que deixou de existir continuam aparecendo no problema.

## 13. Histórico de alterações

| Versão | Data | O que mudou |
|---|---|---|
| 1.0 | 20/11/2026 | Primeira versão: problemas com Pareto (dado da plataforma ou lista digitada), Ishikawa, 5 Porquês e plano de ação 5W2H, avisos de prazo, verificação da eficácia, impressão e parâmetros. |
| 1.1 | 20/11/2026 | Anexos no problema e nas ações. Três fontes novas do Pareto: entregas fora do prazo, ocorrências de entrega e pedidos de compra atrasados. A RNC e a OS levam os porquês e a causa para o problema. Resumo no Painel da Diretoria. |
| 1.2 | 02/12/2026 | Botão **Gerar relatório** nas abas Problemas, Plano de ação e Pareto, com o que está na tela e o filtro impresso (seção 9). Na ficha, o botão Imprimir passou a se chamar Gerar relatório. |
| 1.3 | 02/12/2026 | Modelos do Ishikawa por área: as áreas administrativas (Financeiro, Fiscal, Comercial, Compras e RH) passam a usar Processo, Pessoas, Sistema, Informação e documentos, Regras e políticas e Terceiros, ajustáveis nos Parâmetros. Tipo da ação (corretiva, preventiva e compensação) e acompanhamento da compensação de valores (seção 5.6). |
| 1.4 | 02/12/2026 | Documentos em cada análise: Pareto, Ishikawa, 5 Porquês, 5W2H e Eficácia ganharam o quadro **Documentos desta análise**, com descrição do arquivo. A aba Anexos reúne tudo e permite mudar o anexo de análise (seção 5.5). |
| 1.5 | 02/12/2026 | Diário de andamento das ações: botão **Andamento** em cada ação do 5W2H, com a data do que foi feito, a descrição e um documento opcional; os registros aparecem na linha da ação e nos relatórios (seção 5.7). |
