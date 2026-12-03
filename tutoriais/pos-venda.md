---
titulo: Pós-venda — devolução de venda e visão única do cliente
tela: Comercial › Pós-venda (COM012)
versao: 1.0
atualizado: 2026-12-03
---
## 1. Para que serve

O pós-venda cuida do que acontece **depois que a nota sai**. Nesta primeira etapa, a tela faz duas coisas:

- **Devolução de venda:** registra o pedido de devolução do cliente, ligado à nota, e acompanha até a solução (crédito, reposição, reembolso ou abatimento).
- **Visão do cliente:** mostra em uma tela só tudo o que aconteceu com o cliente nos últimos 12 meses: notas, entregas, ocorrências, reclamações, devoluções, contatos e atendimentos.

A plataforma **registra e acompanha**. Ela não emite a nota de devolução, não lança o crédito no financeiro e não dá entrada no estoque: esses passos continuam nas telas próprias.

| Parte do pós-venda | Onde está |
|---|---|
| Devolução de venda | Esta tela |
| Visão única do cliente | Esta tela |
| Reclamação do cliente | Qualidade › Não Conformidades e Portal do Cliente |
| Comprovante e ocorrência de entrega | Logística › App do Motorista |
| Contato e agenda | Comercial › Carteira e Agenda |
| Atendimento pelo WhatsApp | Comercial › Atendimento |

> Exemplo: o cliente liga dizendo que 320 kg de bobina vieram com furos. O vendedor abre a devolução na nota, o financeiro autoriza, o almoxarifado confere o material que voltou e o financeiro registra o crédito dado. Tudo fica no histórico do cliente.

## 2. A tela

![Figura 1 — Pós-venda: os números do painel e a lista de devoluções em aberto (dados fictícios)](img/pos-venda-1.jpg)

Os cartões do topo são atalhos para a lista.

| Cartão | O que conta |
|---|---|
| Aguardando análise | Pedidos que ainda não foram autorizados nem recusados |
| Aguardando a mercadoria | Autorizadas, com o material a caminho |
| Aguardando a solução | Material recebido (ou devolução sem retorno) à espera do crédito, da reposição ou do reembolso |
| Com prazo vencido | Análise ou retorno da mercadoria fora do prazo dos parâmetros |
| Valor em aberto | Soma das devoluções que ainda não terminaram |

A tela tem quatro abas: **Devoluções**, **Visão do cliente**, **Indicadores** e **Parâmetros**.

## 3. Abrir uma devolução

Clique em **+ Nova devolução**.

![Figura 2 — Nova devolução: o cliente, a nota, o motivo e as quantidades devolvidas de cada item (dados fictícios)](img/pos-venda-2.jpg)

1. Escolha o **cliente**.
2. Escolha a **nota de venda** (aparecem as notas dos últimos 24 meses).
3. Escolha o **motivo** e informe **quem pediu** no cliente.
4. Descreva **o que aconteceu**.
5. Escolha a **solução pedida**. Se ainda não souber, deixe "A definir".
6. Desmarque **A mercadoria vai voltar para a empresa** quando for só um abatimento ou crédito, sem retorno físico.
7. Na lista de itens, informe **quanto está sendo devolvido** de cada um. O botão **Devolver tudo o que resta da nota** preenche todos.
8. Clique em **Abrir devolução**.

| Coluna dos itens | O que significa |
|---|---|
| Na nota | Quantidade vendida |
| Já em devolução | O que já está em outra devolução desta nota |
| Pode devolver | O saldo que ainda cabe devolver |
| Devolver | A quantidade deste pedido |

- A plataforma **não deixa devolver mais do que foi vendido**, somando as outras devoluções da mesma nota.
- O valor da devolução usa o preço unitário da nota.
- Quem autoriza recebe um aviso, e a devolução ganha o prazo de análise dos parâmetros.
- O vendedor só abre devolução para os clientes da carteira dele.

## 4. O andamento da devolução

Clique em uma linha da lista para abrir a ficha.

![Figura 3 — Ficha da devolução: os passos, os itens com o que foi recebido e o histórico (dados fictícios)](img/pos-venda-3.jpg)

| Passo | Quem faz | O que registra |
|---|---|---|
| **Analisar** | Os perfis dos parâmetros (padrão: administrador, diretor e financeiro) | Autoriza ou recusa. Pode ajustar a solução e se a mercadoria volta. A recusa exige o motivo |
| **Receber a mercadoria** | Administrador, financeiro, diretor, compras e produção | A data, a nota de devolução e a quantidade conferida de cada item |
| **Concluir com a solução** | Administrador e financeiro | A solução dada e o documento que comprova |

![Figura 4 — Receber a mercadoria: a data, a nota de devolução e a quantidade conferida de cada item (dados fictícios)](img/pos-venda-4.jpg)

- **Valor de alçada:** acima do valor definido nos parâmetros, só administrador ou diretor autoriza.
- **Sem retorno de mercadoria:** a devolução pula o recebimento e vai direto para a solução.
- **Quantidade recebida diferente da pedida:** fica em destaque na ficha, e quem abriu a devolução recebe aviso.
- **Cancelar:** quem abriu ou quem autoriza, enquanto a mercadoria não foi recebida. O saldo da nota volta a ficar disponível.
- **Comentar:** registra no histórico um contato com o cliente ou uma combinação.
- **Gerar relatório:** imprime a ficha completa da devolução.

| Solução | Quando usar | Documento que comprova (exemplos) |
|---|---|---|
| Crédito para o cliente | O valor fica como crédito para as próximas compras | Lançamento do crédito na conta do cliente |
| Reposição do material | A empresa manda material novo | Nota de reposição |
| Reembolso | O valor é devolvido ao cliente | Comprovante da transferência |
| Abatimento no título | Desconto em um boleto em aberto | Título abatido |

Atenção: a devolução de venda tem efeito fiscal (nota de devolução do cliente ou nota de entrada emitida pela empresa) e financeiro. A plataforma só registra o andamento. Confirme com a contabilidade o procedimento da nota antes de receber o material.

## 5. Visão do cliente

Na aba **Visão do cliente**, escolha o cliente.

![Figura 5 — Visão do cliente: os números de 12 meses e a linha do tempo com notas, entregas, reclamações, devoluções e contatos (dados fictícios)](img/pos-venda-5.jpg)

| Cartão | O que mostra |
|---|---|
| Compras em 12 meses | Valor e número de notas, com a data da última |
| Devoluções | Quantidade, valor e o percentual sobre o que ele comprou |
| Reclamações | Não conformidades de origem "cliente", com as que estão em aberto |
| Ocorrências de entrega | Registradas pelo motorista, com as que estão sem solução |
| Próximo contato | A próxima data agendada na Carteira e Agenda |

A **linha do tempo** junta, do mais recente para o mais antigo:

| Evento | De onde vem |
|---|---|
| Nota | Notas de venda autorizadas |
| Entrega e ocorrência | App do Motorista |
| Reclamação | Qualidade e Portal do Cliente |
| Devolução | Esta tela (clique para abrir a ficha) |
| Contato | Carteira e Agenda |
| WhatsApp | Atendimento |

- **+ Devolução deste cliente** abre o pedido com o cliente já escolhido.
- **Gerar relatório** imprime o resumo e a linha do tempo.
- O vendedor só consulta os clientes da carteira dele.

## 6. Indicadores

![Figura 6 — Indicadores: índice de devolução, motivos, clientes e produtos (dados fictícios)](img/pos-venda-6.jpg)

Escolha o período (o padrão são os últimos 12 meses).

| Indicador | Como é calculado |
|---|---|
| Devoluções no período | Devoluções abertas no período que não foram recusadas nem canceladas |
| Índice de devolução | Valor dessas devoluções ÷ faturamento das notas de venda do mesmo período |
| Por qualidade | Valor das devoluções com motivo marcado como "qualidade" nos parâmetros |
| Até a análise | Média de dias entre a abertura e a análise, comparada com o prazo dos parâmetros |
| Até a conclusão | Média de dias entre a abertura e a solução |

As tabelas mostram as devoluções **por motivo**, **por cliente** e **por produto**. **Gerar relatório** imprime tudo.

## 7. Parâmetros

Só administrador ou diretor altera.

![Figura 7 — Parâmetros: motivos, prazos, quem autoriza e o valor de alçada (dados fictícios)](img/pos-venda-7.jpg)

| Parâmetro | Padrão | Efeito |
|---|---|---|
| Motivos de devolução | 8 motivos | Um por linha, no formato `código | nome | qualidade`. A palavra "qualidade" no fim marca o motivo que conta como problema de qualidade |
| Prazo para analisar o pedido | 3 dias | Depois disso a devolução aparece como atrasada |
| Prazo para a mercadoria voltar | 15 dias | Conta a partir da autorização |
| Valor de alçada | sem limite | Acima deste valor, só administrador ou diretor autoriza |
| Quem autoriza ou recusa | Administrador, diretor e financeiro | O administrador sempre autoriza. Pode incluir Vendas |
| Exigir a descrição | Ligado | A devolução só abre com a descrição do que aconteceu |

## 8. Quem pode o quê

| Ação | Quem |
|---|---|
| Ver as devoluções | Administrador, financeiro, diretor e leitura (todas); vendas (as da carteira dele); compras e produção (para receber) |
| Abrir devolução e comentar | Administrador, financeiro, diretor e vendas |
| Autorizar ou recusar | Os perfis dos parâmetros, respeitado o valor de alçada |
| Receber a mercadoria | Administrador, financeiro, diretor, compras e produção |
| Concluir com a solução | Administrador e financeiro |
| Visão do cliente e indicadores | Administrador, financeiro, diretor, leitura e vendas (carteira dele) |
| Parâmetros | Administrador e diretor |

## 9. Dúvidas frequentes

**A devolução dá entrada no estoque ou gera o crédito sozinha?**
Não. Nesta etapa a plataforma só registra. A entrada é feita pela nota de devolução, em Estoque, e o crédito é lançado no Financeiro.

**O cliente quer devolver parte da nota. Pode?**
Sim. Informe só a quantidade devolvida de cada item. A nota fica com o saldo disponível para outra devolução.

**A nota não aparece na lista.**
A lista traz as notas de venda autorizadas dos últimos 24 meses que estão ligadas ao cliente, pelo cadastro ou pelo CNPJ.

**Não consigo autorizar uma devolução.**
Veja se o seu perfil está em "Quem autoriza" nos parâmetros e se o valor passa da alçada. Acima da alçada, só administrador ou diretor.

**A devolução veio de um defeito. Como trato a causa?**
Abra a não conformidade em Qualidade › Não Conformidades (ou o problema em Análise de Problemas). A reclamação aparece na Visão do cliente junto com a devolução.

**O que vem nas próximas etapas?**
Pesquisa de satisfação depois da entrega, contato ativo pós-entrega e indicadores de reclamação.

## Histórico de versões

| Versão | Data | O que mudou |
|---|---|---|
| 1.0 | 03/12/2026 | Primeira versão: devolução de venda (abrir, analisar com alçada, receber, concluir), visão única do cliente, indicadores e parâmetros. |
