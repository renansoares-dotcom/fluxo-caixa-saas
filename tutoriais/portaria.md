---
titulo: Portaria — veículos, visitantes, documentos e saída de material
tela: Logística › Portaria (LOG007)
versao: 1.0
atualizado: 2026-12-04
---
## 1. Para que serve

A Portaria é o livro da guarita dentro da plataforma. Ela responde a quatro perguntas:

- **Quem está dentro da empresa agora?** Veículos, visitantes e prestadores, com a hora de entrada.
- **O que chegou para cada setor?** Documentos e encomendas recebidos, até a retirada pelo destinatário.
- **O que saiu pelo portão?** Material que saiu com nota fiscal ou com autorização do escritório, e o que ainda precisa voltar.
- **Onde estão os veículos da empresa?** Saída e retorno, com a quilometragem.

A portaria **registra**. Nada do que é lançado aqui vai ao financeiro, ao estoque ou ao fiscal.

| O que a portaria registra | Como abre | Como fecha |
|---|---|---|
| Veículo de terceiro (carga, descarga, visitante, prestador) | Entrada | Saída |
| Pessoa a pé (visitante, prestador) | Entrada | Saída |
| Veículo da empresa | Saída | Retorno |
| Documento ou encomenda | Recebimento | Entrega a quem retirou |
| Material | Saída | Retorno, quando o material volta |

> Exemplo: chega um caminhão com resina. O porteiro digita a placa, a plataforma preenche o motorista e a transportadora da última visita, e o comprador recebe o aviso. Na saída, um clique encerra o registro com a hora.

## 2. Quem usa

O porteiro entra com o perfil **Portaria**. Ele só enxerga esta tela, os avisos, o Meu Portal e os manuais. Não vê financeiro, cadastros nem relatórios de outras áreas.

Para criar o acesso do porteiro: Configurações › Usuários, convide com o perfil **Portaria**.

| Quem | O que faz | Padrão |
|---|---|---|
| Opera a portaria | Registra entradas, saídas, recebimentos e libera material | Administrador e Portaria |
| Consulta | Enxerga a portaria e gera os relatórios, sem lançar | Administrador, Diretor e Financeiro |
| Autoriza saída de material | Registra a autorização que a portaria confere no portão | Administrador, Diretor e Financeiro |
| Cancela um registro | Marca como cancelado um lançamento errado, com motivo | Administrador |

Todas essas listas são alteradas nos Parâmetros (seção 9).

## 3. A tela

![Figura 1 — Portaria: os números do momento e o que está em aberto (dados fictícios)](img/portaria-1.jpg)

Os botões do topo abrem os quatro tipos de registro. Os cartões mostram a situação do momento e levam à lista correspondente.

| Cartão | O que conta |
|---|---|
| Veículos dentro | Veículos de terceiros no pátio. Avisa quando algum passou do tempo de permanência |
| Pessoas dentro | Visitantes, prestadores e acompanhantes |
| Veículos da empresa fora | Saíram e ainda não retornaram |
| Documentos a retirar | Protocolos aguardando o destinatário. Avisa os parados há dias |
| Saídas autorizadas | Material liberado pelo escritório que ainda não passou pelo portão |
| Material a retornar | Material que saiu e deve voltar. Fica vermelho com a previsão vencida |

A aba **Agora** é a tela de trabalho do porteiro: mostra só o que está em aberto, com o botão de fechar em cada linha. O tempo de permanência anda sozinho enquanto a tela está aberta.

## 4. Veículos e pessoas

### 4.1 Entrada de veículo

![Figura 2 — Veículo na portaria: a placa preenche o motorista e a empresa da última visita (dados fictícios)](img/portaria-2.jpg)

1. Clique em **+ Veículo**.
2. Digite a placa. Se o veículo já esteve na empresa, a plataforma preenche o motorista, o documento e a transportadora, e mostra quantas vezes ele passou.
3. Escolha a categoria e confira os dados.
4. Informe o destino: o setor, a pessoa da empresa ou o nome de quem o visitante procura. A pessoa da empresa recebe um aviso na plataforma.
5. Clique em **Registrar entrada**.

A hora é a do momento. Para lançar um movimento que já aconteceu, preencha o campo de hora. O limite para trás é um parâmetro (12 horas no padrão).

A plataforma não deixa abrir dois registros para a mesma placa. Se aparecer o aviso de registro em aberto, encerre o anterior primeiro.

### 4.2 Pessoa a pé

O botão **+ Pessoa** abre o mesmo cadastro, sem a placa. O documento preenche o nome e a empresa de quem já veio antes. Use o campo de acompanhantes quando entrarem várias pessoas juntas.

### 4.3 Saída

![Figura 3 — Registrar a saída: a hora e a observação (dados fictícios)](img/portaria-3.jpg)

Na aba Agora, clique em **Registrar saída** na linha do veículo ou da pessoa. A plataforma grava a hora e o tempo de permanência.

### 4.4 Veículo da empresa

No veículo da empresa, a ordem se inverte: o registro abre na **saída** e fecha no **retorno**.

1. Clique em **+ Veículo** e escolha a categoria **Veículo da empresa**.
2. Informe a placa, o motorista, o motivo e a quilometragem.
3. No retorno, clique em **Registrar retorno** e informe a quilometragem. A ficha mostra quanto o veículo rodou.

### 4.5 A lista

![Figura 4 — Veículos e pessoas: o histórico do período, com busca e filtros (dados fictícios)](img/portaria-4.jpg)

A aba **Veículos e pessoas** traz o histórico do período escolhido. A busca aceita número, placa, nome, empresa e setor. Clique em uma linha para ver a ficha completa.

## 5. Documentos e encomendas

![Figura 5 — Documento ou encomenda recebida: o remetente, a referência e o destinatário (dados fictícios)](img/portaria-5.jpg)

1. Clique em **+ Documento ou encomenda**.
2. Escolha o tipo e informe de quem veio.
3. Informe a referência, quando houver: número da nota, AR ou código de rastreio.
4. Informe o destinatário. A pessoa da empresa recebe o aviso para retirar na portaria.
5. Clique em **Registrar recebimento**. A plataforma gera o número do protocolo.

![Figura 6 — Documentos e encomendas: o que aguarda retirada e o que já foi entregue (dados fictícios)](img/portaria-6.jpg)

Na retirada, clique em **Entregar** e informe quem está levando. Se o item não era da empresa, marque **devolvido ao remetente** e escreva o motivo.

## 6. Saída de material

Material só passa pelo portão de duas formas:

| Forma | Quem registra | O que a portaria confere |
|---|---|---|
| Com nota fiscal | A portaria, na hora | O número da nota. A plataforma procura a nota de saída e avisa quando não encontra |
| Com autorização | O escritório, antes | A autorização pendente, que aparece na aba Agora |

### 6.1 Autorizar a saída (escritório)

![Figura 7 — Autorizar saída de material: o que sai, por que e se volta (dados fictícios)](img/portaria-7.jpg)

1. Clique em **Autorizar saída de material**.
2. Descreva o material, a quantidade, o motivo e o destino.
3. Se o material volta (conserto, empréstimo, aferição), marque a opção e informe a previsão.
4. Clique em **Autorizar**. A portaria é avisada.

### 6.2 Liberar a saída (portaria)

- **Com autorização:** na aba Agora, clique em **Liberar saída** e informe quem está levando.
- **Com nota fiscal:** clique em **+ Saída de material**, informe o número da nota, o material e quem está levando.

Sem nota e sem autorização, a plataforma não libera. Essa trava é um parâmetro.

### 6.3 Retorno

![Figura 8 — Saída de material: o que saiu, o que retornou e o que está com a previsão vencida (dados fictícios)](img/portaria-8.jpg)

Quando o material volta, clique em **Registrar retorno** e descreva o estado. Quem autorizou a saída recebe o aviso.

## 7. Cancelar um lançamento errado

Abra a ficha do registro e clique em **Cancelar registro**. O motivo é obrigatório.

O registro **não some**: continua na lista como cancelado, com o motivo e o nome de quem cancelou. No padrão, só o administrador cancela. Quem autoriza saída de material pode cancelar a própria autorização enquanto ela não foi usada.

## 8. Relatórios

Cada aba tem o botão **Gerar relatório**, que respeita o período, a situação e a busca da tela.

| Relatório | O que traz |
|---|---|
| Livro da portaria | Veículos e pessoas, com abertura, fechamento, tempo e o porteiro que lançou |
| Protocolo da portaria | Documentos e encomendas, com quem retirou e quando |
| Saída de material | Documento, material, portador, quem autorizou, saída e retorno |

## 9. Parâmetros

![Figura 9 — Parâmetros: quem opera, consulta, autoriza e cancela; setores, tipos de documento, obrigatoriedades e prazos (dados fictícios)](img/portaria-9.jpg)

Só o administrador altera, e ele nunca fica de fora das listas.

| Parâmetro | O que faz | Padrão |
|---|---|---|
| Quem opera, consulta, autoriza, cancela | Define os perfis de cada papel na portaria | Ver seção 2 |
| Setores | Lista do campo "Setor" | 11 setores |
| Tipos de documento e encomenda | Lista do campo "Tipo" do protocolo | 6 tipos |
| Exigir o documento de quem entra | Vale para visitante, prestador e motorista | Ligado |
| Exigir o setor ou a pessoa procurada | Ninguém entra sem destino | Ligado |
| Material sem nota só sai com autorização | Desligado, o porteiro informa quem autorizou | Ligado |
| Avisar a pessoa da empresa | Aviso na plataforma quando chega algo para ela | Ligado |
| Lançar até quantas horas para trás | Limite para registrar um movimento que já aconteceu | 12 horas |
| Alerta de permanência | Destaca quem está dentro há mais tempo que isso | 12 horas |
| Alerta de documento parado | Destaca o protocolo sem retirada | 3 dias |

## 10. Dados pessoais

Nome e documento de visitantes, prestadores e motoristas são dados pessoais. Registre só o necessário para o controle de acesso e mantenha o acesso à tela restrito aos perfis que precisam. O prazo de guarda e o aviso ao visitante seguem a política de privacidade da empresa, a definir com o responsável pela LGPD.

## 11. Perguntas frequentes

**O porteiro esqueceu de registrar a saída. E agora?**
Registre a saída informando a hora real, dentro do limite de horas para trás. Passado o limite, registre com a hora de agora e escreva o ocorrido na observação.

**A placa já tem registro em aberto.**
O veículo entrou e a saída não foi lançada. Encerre o registro antigo e abra o novo.

**A nota fiscal não foi localizada na plataforma.**
A saída é registrada do mesmo jeito, com o aviso. Acontece quando a nota ainda não foi importada ou o número foi digitado errado.

**A pessoa procurada não está na lista.**
A lista traz quem é usuário da plataforma. Para os demais, escolha o setor ou escreva o nome no campo ao lado; nesse caso não há aviso automático.

**Quem recebe o aviso da saída autorizada?**
Todos os usuários com perfil de operar a portaria.

**A portaria dá entrada no estoque ou baixa na nota?**
Não. Ela só registra a passagem pelo portão. O recebimento da mercadoria continua em Estoque › Recebimento.

**O que vem nas próximas etapas?**
Ligação com a Frota (quilometragem e motorista dos veículos da empresa) e com o Recebimento do Estoque (a chegada do caminhão abre o aviso de mercadoria a receber).

## Histórico de versões

| Versão | Data | O que mudou |
|---|---|---|
| 1.0 | 04/12/2026 | Primeira versão: perfil Portaria, veículos e pessoas, veículo da empresa com quilometragem, protocolo de documentos e encomendas, saída de material por nota ou autorização, relatórios e parâmetros. |
