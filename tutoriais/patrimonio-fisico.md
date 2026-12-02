---
titulo: Patrimônio físico e descarte — etiquetar bens e controlar a sucata
tela: Compras › Estoque › Patrimônio físico e descarte (EST013)
versao: 1.2
atualizado: 2026-12-02
---
## 1. Para que serve

Esta tela cuida do **lado físico** dos equipamentos, máquinas, ferramentas e móveis da empresa:

- **etiquetar** o que é encontrado no inventário, mesmo sem nota fiscal e sem valor;
- registrar o **estado** de cada bem;
- manter a **fila de descarte**: tudo o que está quebrado ou sucateado, há quanto tempo e qual destino terá;
- pedir a **aprovação** do destino e registrar a **baixa** quando o bem sai da empresa.

A plaqueta é a mesma do **Ativo Imobilizado** (Contabilidade). A diferença é o que cada tela mostra:

| Tela | Para quem | O que mostra |
|---|---|---|
| Patrimônio físico e descarte | Almoxarifado, compras, produção, financeiro e diretoria | Onde o bem está, o estado e o destino. **Sem valores** |
| Ativo Imobilizado | Financeiro e contabilidade | Custo, depreciação, nota fiscal e créditos |

> Exemplo: no inventário do almoxarifado aparece um motor elétrico queimado, sem identificação. Ele é etiquetado na hora como **sucata**, entra na fila de descarte e fica lá, visível, até alguém decidir se vende, doa ou descarta.

## 2. A tela

![Figura 1 — Patrimônio físico e descarte: os números do painel e a fila de descarte, do bem parado há mais tempo para o mais recente (dados fictícios)](img/patrimonio-fisico-1.jpg)

Os cartões do topo são atalhos: clique em um deles para ver a lista correspondente.

| Cartão | O que conta |
|---|---|
| Bens etiquetados | Todos os bens que não foram baixados |
| Fila de descarte | Bens quebrados ou sucateados que ainda estão na empresa |
| Sem destino definido | Bens da fila que ninguém decidiu o que fazer |
| Aguardando aprovação | Destino proposto (vender, doar ou descartar) à espera do administrador ou diretor |
| Liberados para a baixa | Destino aprovado; falta registrar a saída |
| Parados há mais de N dias | Bens na fila há mais tempo que o prazo dos parâmetros |

Na busca, você pode **ler a plaqueta com o leitor** ou digitar parte da descrição, da série ou do local.

## 3. Etiquetar um bem encontrado

Use **+ Etiquetar bem** para o que não tem cadastro.

![Figura 2 — Etiquetar bem: o cadastro rápido do que foi encontrado, com o estado e a foto (dados fictícios)](img/patrimonio-fisico-2.jpg)

1. Escreva **o que é** o bem.
2. Preencha marca, modelo e série, se houver.
3. Informe **onde está** e o responsável.
4. Escolha o **estado** (tabela abaixo).
5. Tire ou escolha a **foto** (opcional). No celular, o campo abre a câmera.
6. Clique em **Salvar e imprimir a etiqueta** ou em **Salvar e etiquetar outro**, para cadastrar vários em sequência.

| Estado | Quando usar | O que acontece |
|---|---|---|
| Bom | Funciona e está conservado | Fica em uso |
| Regular | Funciona, com desgaste | Fica em uso |
| Ruim | Funciona mal, perto de parar | Fica em uso |
| Quebrado | Não funciona, mas pode ter conserto | Entra na fila de descarte |
| Sucata | Não funciona e não compensa consertar | Entra na fila de descarte |

O bem cadastrado aqui é de **controle físico**: não tem valor, não deprecia e não gera lançamento contábil. Se o bem tem nota fiscal e deve ser depreciado, o cadastro é feito em **Contabilidade › Ativo Imobilizado**, e ele aparece aqui automaticamente.

## 4. A etiqueta

- **Etiqueta**, na linha do bem, imprime a plaqueta dele.
- **Etiquetas**, na barra da lista, imprime as de todos os bens do filtro atual (até 300 por vez).
- A etiqueta sai no **mesmo tamanho das etiquetas de mercadoria** (padrão 100 × 70 mm), uma por página, para a impressora de etiquetas. O tamanho é definido em **Estoque › Parâmetros › Etiquetas** e vale para as duas.

O que vem impresso:

| Campo | Quando aparece |
|---|---|
| Empresa, código QR, plaqueta e descrição | Sempre |
| Estado (e desde quando, se quebrado ou sucata) | Quando o estado foi informado |
| Local | Quando informado |
| Marca / modelo, série e responsável | Quando informados |
| Destino | Bem na fila de descarte |
| Classe e data de aquisição | Bem do imobilizado |
| Etiquetado em | Bem de controle físico |
| Observação | Quando há: a do destino, na fila de descarte, ou a do cadastro |

- O bem **quebrado** ou **sucata** sai com uma **faixa preta de aviso** ("QUEBRADO — NÃO USAR" ou "SUCATA — AGUARDANDO DESCARTE").
- A etiqueta mostra os dados do momento da impressão. Se o estado, o local ou o destino mudar, **imprima de novo**.
- Em etiqueta menor, as letras encolhem na mesma proporção e as últimas linhas podem ficar de fora.

Ao ler o QR com o celular, a plataforma abre o bem.

## 5. Estado e destino

Clique em **Estado** (ou **Estado e destino**) na linha do bem.

![Figura 3 — Estado e destino: o que fazer com o bem quebrado ou sucateado (dados fictícios)](img/patrimonio-fisico-3.jpg)

Quando o estado é quebrado ou sucata, escolha o **destino**:

| Destino | O que significa | Precisa de aprovação |
|---|---|---|
| A definir | Ninguém decidiu ainda | Não |
| Consertar | Vai para conserto; o bem continua na fila até voltar a funcionar | Não |
| Vender | Venda como usado ou como sucata | Sim |
| Doar | Doação | Sim |
| Descartar | Descarte sem retorno financeiro | Sim |

- Use a **observação** para registrar o que quebrou, o orçamento do conserto ou quem pode comprar a sucata.
- Ao marcar quebrado ou sucata, a plataforma guarda a data em que o bem saiu de uso.
- Se o bem for **consertado**, mude o estado para bom, regular ou ruim: ele sai da fila.
- **Trocar o destino derruba a aprovação anterior.**

## 6. Aprovação do destino

Vender, doar e descartar dependem da aprovação de um **administrador** ou **diretor**, que recebe um aviso.

![Figura 4 — Aprovação do destino pelo administrador ou diretor (dados fictícios)](img/patrimonio-fisico-4.jpg)

- **Aprovar** libera a baixa do bem.
- **Devolver** exige o motivo e volta o destino para "a definir".

A exigência de aprovação pode ser desligada nos parâmetros (seção 10).

## 7. Baixa: a saída do bem

Com o destino aprovado, quem tem perfil **financeiro** ou **administrador** vê o botão **Baixar**.

1. Informe a **data da saída**.
2. Na venda, informe o **valor recebido**.
3. Descreva **como saiu**: o comprador, quem recebeu a doação ou onde foi descartado.

| Destino aprovado | Tipo da baixa registrada |
|---|---|
| Vender | Venda |
| Doar | Doação |
| Descartar | Sucata / descarte |

- Bem de **controle físico**: a baixa só tira o bem da lista; não gera lançamento contábil.
- Bem do **imobilizado**: a baixa entra no cálculo do mês em Contabilidade › Ativo Imobilizado.

Atenção: vender, doar ou descartar um bem da empresa pode ter efeito contábil, fiscal e jurídico (por exemplo, nota fiscal na venda e regras próprias para empresa em recuperação judicial). A plataforma **registra e organiza**; confirme o procedimento com a contabilidade e o jurídico antes de dar saída no bem.

## 8. Editar e excluir

Estes dois botões só aparecem para os **perfis autorizados no parâmetro** (seção 10). No padrão, só o **administrador**.

**Editar** corrige os dados físicos do bem: o que é, marca, modelo, série, onde está, responsável e observação.

- O estado e o destino continuam no botão **Estado**.
- No bem do imobilizado, valor, classe e datas não mudam por aqui.
- A mudança de local ou de responsável entra no histórico do bem.
- Depois de editar, **imprima a etiqueta de novo**.

**Excluir** apaga o bem de controle físico, com as fotos e o histórico. Serve para cadastro errado, duplicado ou de teste.

![Figura 5 — Excluir bem: só para os perfis autorizados, com o motivo (dados fictícios)](img/patrimonio-fisico-5.jpg)

1. Clique em **Excluir** na linha do bem.
2. Informe o **motivo**.
3. Confirme. A exclusão **não tem volta**.

| Situação | O que fazer |
|---|---|
| Cadastro errado, duplicado ou de teste | Excluir |
| O bem existiu e saiu da empresa (vendido, doado, descartado) | **Baixar** (seção 7): o registro fica guardado |
| Bem do imobilizado (com valor) | Não é excluído por aqui; sai pela baixa |

- O motivo e quem excluiu ficam na trilha de auditoria.
- Retire a etiqueta do equipamento: a plaqueta deixa de existir. Se o bem excluído era o último cadastrado, o próximo cadastro reaproveita o número.

## 9. Relatório

**Gerar relatório** monta a **Fila de descarte de bens** no padrão de relatórios da plataforma, pronto para levar à Diretoria:

- o resumo (quantos bens, quantos quebrados e sucata, quantos em cada passo e quantos parados além do prazo);
- uma seção para cada passo: aguardando aprovação, sem destino, liberados para a baixa e aguardando conserto;
- em cada bem: plaqueta, estado, local, desde quando está fora de uso, dias parado, destino, observação e aprovação.

O relatório não traz valores.

## 10. Parâmetros

Ficam em **Contabilidade › Ativo Imobilizado › Parâmetros do imobilizado**, em Regras gerais.

| Parâmetro | Padrão | Efeito |
|---|---|---|
| Descarte exige aprovação | Ligado | Vender, doar ou descartar só libera a baixa depois da aprovação de administrador ou diretor |
| Alerta de bem parado (dias) | 30 | Bem na fila há mais dias que isso aparece em destaque e é contado no cartão do painel |
| Etiqueta com a faixa de aviso | Ligado | A etiqueta do bem quebrado ou sucateado sai com a faixa preta |
| Quem pode editar e excluir bens | Administrador | Perfis que veem os botões **Editar** e **Excluir**: administrador (sempre), diretor, financeiro, compras e produção. **Só o administrador muda esta lista** |
| Prefixo da plaqueta | PAT | Início do código da plaqueta (PAT-000001) |

## 11. Quem pode o quê

| Ação | Quem |
|---|---|
| Ver a lista e gerar o relatório | Administrador, financeiro, diretor, leitura, compras e produção |
| Etiquetar bem, mudar estado e destino, enviar foto | Administrador, financeiro, diretor, compras e produção |
| Aprovar ou devolver o destino | Administrador e diretor |
| Baixar o bem | Administrador e financeiro |
| Editar os dados e excluir o bem de controle físico | Os perfis do parâmetro (padrão: só o administrador) |

## 12. Dúvidas frequentes

**Encontrei um equipamento sem nota e sem valor. Posso cadastrar?**
Sim, por **+ Etiquetar bem**. Ele entra como controle físico e não mexe na contabilidade.

**O bem já está no Ativo Imobilizado. Preciso cadastrar de novo?**
Não. Ele já aparece aqui com a mesma plaqueta. Use **Estado** para marcar como quebrado ou sucata.

**O que acontece com a depreciação do bem do imobilizado que quebrou?**
Nada muda sozinho. A depreciação segue até a baixa. Fale com a contabilidade se o bem ficar parado por muito tempo.

**Cadastrei um bem errado. Como apago?**
O administrador (ou outro perfil autorizado no parâmetro) usa **Excluir**, informando o motivo. Quem não tem a permissão pede a ele.

**Não vejo os botões Editar e Excluir.**
Seu perfil não está na lista do parâmetro "Quem pode editar e excluir bens". Só o administrador altera essa lista.

**Aprovei o destino por engano.**
Mude o destino em **Estado e destino**: a aprovação cai e o pedido volta para a fila de aprovação.

**O botão Baixar não aparece.**
Ele só aparece para o financeiro ou administrador, depois de o destino (vender, doar ou descartar) ter sido aprovado.

**Li o QR da etiqueta com o celular e nada aconteceu.**
É preciso estar com a plataforma aberta e logado no celular. O QR abre o bem dentro da plataforma.

## Histórico de versões

| Versão | Data | O que mudou |
|---|---|---|
| 1.0 | 02/12/2026 | Primeira versão: cadastro rápido com etiqueta, estado do bem, fila de descarte, aprovação do destino, baixa e relatório. |
| 1.1 | 02/12/2026 | Etiqueta no mesmo tamanho das etiquetas de mercadoria (padrão 100 × 70 mm, uma por página) e com mais detalhes: estado, local, marca e modelo, série, responsável, destino, data e observação (seção 4). |
| 1.2 | 02/12/2026 | Editar e excluir bem, só para os perfis autorizados no parâmetro (padrão: administrador), com motivo na exclusão (seção 8). |
