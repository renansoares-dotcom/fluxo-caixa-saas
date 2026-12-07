---
titulo: Rastreamento da frota — mapa, caminho do dia e integração com o rastreador
tela: Logística › Rastreamento (LOG008)
versao: 1.0
atualizado: 2026-12-07
---
## 1. Para que serve

O Rastreamento mostra onde está cada veículo da frota, a partir das posições que o rastreador instalado no veículo envia. Ele responde a quatro perguntas:

- **Onde está cada veículo agora?** No mapa e na lista, com a hora da última posição.
- **O veículo está rodando, parado ou desligado?** A situação é calculada pelos tempos dos parâmetros.
- **Por onde ele passou hoje?** O caminho do dia, com as paradas, a distância e a velocidade máxima.
- **Algum rastreador parou de enviar?** O veículo sem sinal aparece em destaque.

O ambiente foi construído **antes da escolha do fornecedor do rastreador**. Qualquer rastreador que envie as posições para um endereço na internet funciona, sem programação nova. Enquanto o aparelho não chega, a posição de teste permite conferir a tela.

O Rastreamento é **só consulta**. Nada do que chega aqui gera lançamento no financeiro, no fiscal ou no estoque.

| Situação | O que significa |
|---|---|
| Em movimento | O veículo andou nos últimos minutos (parada curta, como semáforo, não muda a situação). |
| Parado | Está sem andar há mais tempo que o parâmetro "parado depois de". |
| Desligado | O rastreador informou a ignição desligada. |
| Sem sinal | Nenhuma posição chegou dentro do tempo do parâmetro "sem sinal depois de". |
| Aguardando a 1ª posição | O rastreador está cadastrado e ainda não enviou nada. |
| Sem rastreador | O veículo não tem rastreador ativo cadastrado. |

> Exemplo: o caminhão TRK-01 saiu às 7h para duas entregas. Às 8h a tela mostra "em movimento, 72 km/h". No fim do dia, o caminho mostra 2 paradas, de 22 e 14 minutos, e 10,3 km percorridos.

## 2. Quem usa

O administrador define, nos parâmetros, quais perfis consultam o rastreamento. No início, consultam o Administrador, a Diretoria e o Financeiro. O item só aparece no menu de quem pode consultar.

| Ação | Quem faz |
|---|---|
| Ver o mapa, a lista e o caminho do dia | Perfis marcados em "Quem consulta" |
| Ver a lista de rastreadores | Perfis marcados em "Quem consulta" |
| Cadastrar, editar e excluir rastreador | Administrador |
| Lançar e apagar posição de teste | Administrador |
| Gerar a chave de recepção | Administrador |
| Alterar os parâmetros | Administrador |

## 3. A tela

![Figura 1 — Rastreamento: os números da frota, a lista por situação e o mapa (dados fictícios)](img/rastreamento-1.jpg)

O alto da tela traz seis números. Clicar em um número filtra a lista e o mapa.

| Número | O que conta |
|---|---|
| Veículos | Veículos ativos da frota e quantos têm rastreador. |
| Em movimento | Rodando agora; avisa quantos estão acima do limite de velocidade. |
| Parados | Parados e desligados. |
| Fora da empresa | Além do raio informado nos parâmetros. |
| Sem sinal | Sem posição há mais tempo que o parâmetro. |
| Sem rastreador | Sem aparelho cadastrado ou aguardando a primeira posição. |

As abas são **Mapa**, **Rastreadores**, **Integração** e **Parâmetros**. As duas últimas aparecem só para o administrador.

O selo no canto mostra se a recepção está ligada e há quanto tempo chegou a última posição.

## 4. O mapa

### 4.1 Lista e mapa

À esquerda fica a lista dos veículos, em ordem de situação. À direita fica o mapa, com um marcador por veículo:

| Marcador | Situação |
|---|---|
| Verde | Em movimento |
| Laranja | Em movimento acima do limite de velocidade |
| Azul | Parado |
| Cinza | Desligado |
| Vermelho | Sem sinal |

O círculo azul claro marca a empresa, com o raio dos parâmetros.

1. Use a busca para achar o veículo por código, placa ou motorista.
2. Use o filtro para ver só uma situação.
3. Clique em **Ver todos no mapa** para enquadrar a frota inteira.

A tela se atualiza sozinha, no intervalo dos parâmetros. O botão **Atualizar** busca as posições na hora.

O mapa de ruas vem do OpenStreetMap e precisa de internet. Sem ele, os marcadores aparecem sobre uma grade e a lista continua valendo.

### 4.2 Veículo escolhido

![Figura 2 — Veículo escolhido: a situação, a última posição, a velocidade e o hodômetro (dados fictícios)](img/rastreamento-2.jpg)

Clique no veículo, na lista ou no mapa. Abaixo do mapa aparecem a situação, a hora da última posição, a velocidade, a ignição, o hodômetro e a coordenada.

O botão **Abrir no Google Maps** abre o ponto em outra aba, para ver o endereço e a rota.

A ignição e o hodômetro só aparecem quando o rastreador envia esses dados.

## 5. Caminho do dia

![Figura 3 — Caminho do dia: o percurso no mapa, as paradas e os totais (dados fictícios)](img/rastreamento-3.jpg)

1. Escolha o veículo.
2. Escolha o dia.
3. Clique em **Mostrar o caminho**.

O mapa desenha o percurso em azul e marca as paradas em amarelo. Abaixo aparecem:

| Total | Como é calculado |
|---|---|
| Percorrido | Soma das distâncias em linha reta entre as posições. É uma estimativa; o hodômetro do veículo é a medida oficial. |
| Em movimento | Tempo entre posições com deslocamento. |
| Paradas | Vezes em que o veículo ficou no mesmo lugar por mais tempo que o parâmetro "parado depois de". |
| Velocidade máxima | Maior velocidade informada pelo rastreador no dia. |

Cada parada tem a hora de início, a de fim, a duração e o link do local.

Saltos impossíveis de posição, que acontecem quando o aparelho perde o satélite, ficam fora do percurso e da distância.

## 6. Rastreadores

![Figura 4 — Rastreadores: o aparelho de cada veículo, a última posição e a quantidade recebida (dados fictícios)](img/rastreamento-4.jpg)

Cada veículo tem um rastreador ativo. A lista mostra o identificador, a data de instalação, a última posição e quantas posições o aparelho já enviou.

### 6.1 Cadastrar o rastreador

![Figura 5 — Novo rastreador: o veículo e o identificador que o aparelho envia (dados fictícios)](img/rastreamento-5.jpg)

1. Clique em **+ Rastreador**.
2. Escolha o veículo. A lista traz os veículos de Logística › Frota e Parâmetros que ainda não têm rastreador ativo.
3. Digite o **identificador**: o código que o aparelho envia junto com a posição. Em geral é o IMEI, impresso no aparelho e informado pelo fornecedor.
4. Salve.

O identificador precisa ser igual ao que o fornecedor envia. Posição de aparelho não cadastrado é recusada e entra na contagem de recusadas da aba Integração.

Para trocar de aparelho, **desative** o rastreador antigo e cadastre o novo. O histórico do veículo é mantido. **Excluir** apaga o rastreador e todas as posições dele, sem volta; use só para cadastro feito por engano.

### 6.2 Posição de teste

![Figura 6 — Posição de teste: confere o mapa antes de o rastreador real estar ligado (dados fictícios)](img/rastreamento-6.jpg)

A posição de teste serve para conferir o mapa e as situações antes de o rastreador real estar instalado.

1. Na linha do rastreador, clique em **Posição de teste**.
2. Informe a latitude, a longitude, a velocidade e a ignição.
3. Clique em **Lançar**. A tela vai ao mapa, com o veículo no ponto informado.

As posições de teste ficam marcadas. O botão **Apagar posições de teste** remove todas de uma vez e não mexe nas posições reais.

## 7. Integração com o fornecedor

![Figura 7 — Integração: o endereço, a chave e o formato que o fornecedor do rastreador usa (dados fictícios)](img/rastreamento-7.jpg)

O fornecedor do rastreador precisa de duas informações: o **endereço de recepção** e a **chave de recepção**. No contrato, peça o recurso de envio das posições para um endereço do cliente. Os fornecedores chamam de webhook, encaminhamento de dados ou integração por API.

### 7.1 Passo a passo

1. Cadastre os rastreadores, com o identificador de cada aparelho.
2. Na aba **Integração**, clique em **Gerar a chave**. A chave aparece **uma única vez**. Copie e entregue ao fornecedor por um canal seguro.
3. Copie o **endereço de recepção** e entregue junto.
4. Na aba **Parâmetros**, marque **Recepção ligada** e salve.
5. Peça ao fornecedor um envio de teste e confira o veículo no mapa.

A plataforma guarda só o resumo da chave, não a chave. Se ela se perder ou vazar, gere outra: a anterior deixa de valer na hora.

### 7.2 Formato

São obrigatórios o identificador do aparelho, a latitude e a longitude. Velocidade, ignição, hodômetro, direção e hora são opcionais. Sem a hora, vale a hora da chegada.

Os nomes dos campos podem vir em português ou inglês (por exemplo, `imei`, `latitude`, `longitude`, `speed`, `ignition`). Cada chamada aceita até 500 posições.

A chave pode ir de três formas, conforme o que o fornecedor aceitar:

| Forma | Onde |
|---|---|
| Cabeçalho `x-chave` | Preferida |
| Cabeçalho `Authorization: Bearer` | Alternativa |
| No fim do endereço, `&k=CHAVE` | Só quando o fornecedor não envia cabeçalho |

Se a velocidade do fornecedor vier em nós, acrescente `&nos=1` ao endereço.

### 7.3 Conferir antes de ligar

No quadro **Conferir o que o fornecedor envia**, cole um exemplo recebido do fornecedor e clique em **Conferir**. A plataforma mostra como vai ler cada campo e se o aparelho está cadastrado. Nada é gravado.

O quadro **Recepção** mostra a última posição recebida, o total gravado e o total recusado.

| Resposta ao fornecedor | Motivo |
|---|---|
| Chave de recepção inválida | Chave errada, ou uma nova chave foi gerada. |
| Rastreamento desligado | A recepção está desligada nos parâmetros. |
| Nenhuma posição reconhecida | Faltou o identificador, a latitude ou a longitude. |
| Aparelho na lista de desconhecidos | O identificador não está cadastrado na aba Rastreadores. |

## 8. Parâmetros

![Figura 8 — Parâmetros: quem consulta, os tempos, o limite de velocidade e o local da empresa (dados fictícios)](img/rastreamento-8.jpg)

| Parâmetro | Para que serve | Valor inicial |
|---|---|---|
| Recepção ligada | Aceita as posições do fornecedor. Só liga depois de gerar a chave. | Desligada |
| Fornecedor do rastreador | Nome para referência. | Em branco |
| Quem consulta | Perfis que veem o rastreamento. | Administrador, Diretoria, Financeiro |
| Parado depois de | Minutos sem andar para a situação virar "parado". | 5 |
| Sem sinal depois de | Minutos sem posição para a situação virar "sem sinal". | 30 |
| Limite de velocidade | Acima disso a tela destaca o veículo. | 90 km/h |
| Atualizar a tela a cada | Intervalo da atualização automática. | 30 segundos |
| Guardar o histórico por | Posições mais antigas são apagadas sozinhas, toda madrugada. | 90 dias |
| Local da empresa | Latitude, longitude e raio. Define "na empresa" e "fora da empresa". | Em branco, 300 m |

Para achar a coordenada da empresa: no Google Maps, clique com o botão direito sobre o local e copie os dois números.

## 9. Dados pessoais e uso do rastreamento

A posição de um veículo com motorista identificado é dado pessoal do motorista. Antes de ligar o rastreamento na frota:

- informe os motoristas, por escrito, de que os veículos são rastreados e para quê;
- mantenha a consulta restrita aos perfis que precisam;
- defina o prazo de guarda do histórico com o responsável pela LGPD e com o jurídico.

O uso das posições para controle de jornada tem regras trabalhistas próprias. Esta tela não faz esse controle; se a empresa quiser usar para isso, consulte antes o jurídico e a contabilidade.

## 10. Perguntas frequentes

**Já escolhi o fornecedor. O que peço a ele?**
O envio das posições para o endereço da aba Integração, com a chave. Entregue também o exemplo de formato da mesma aba.

**O fornecedor só oferece uma API para consulta, sem envio.**
Esta etapa recebe as posições enviadas pelo fornecedor. A busca periódica na API do fornecedor fica para a etapa seguinte, quando o fornecedor estiver definido.

**O veículo aparece "sem sinal".**
O rastreador não enviou posição dentro do tempo do parâmetro. Causas comuns: veículo em área sem cobertura de celular, bateria desligada ou aparelho com defeito. Confira com o fornecedor.

**A posição chegou e o veículo não apareceu no mapa.**
Confira, na aba Rastreadores, se o identificador é igual ao que o fornecedor envia e se o rastreador está ativo. O quadro Conferir, na aba Integração, mostra a leitura.

**O total percorrido é diferente do hodômetro.**
O total da tela soma linhas retas entre posições e fica um pouco abaixo do real. Para custo e manutenção, vale o hodômetro.

**O mapa ficou sem as ruas.**
O mapa de ruas depende de internet e do serviço do OpenStreetMap. As posições continuam aparecendo sobre a grade.

**O rastreamento gera alguma coisa no financeiro ou na frota?**
Não. Nesta etapa ele só mostra a posição.

**O que vem nas próximas etapas?**
Avisos (excesso de velocidade, saída fora do horário, sem sinal), ligação com as cargas da Logística e com a Portaria, quilometragem automática para a Frota e a busca na API do fornecedor, quando ele for escolhido.

## Histórico de versões

| Versão | Data | O que mudou |
|---|---|---|
| 1.0 | 07/12/2026 | Primeira versão: mapa da frota, situação de cada veículo, caminho do dia, cadastro de rastreadores, posição de teste, integração com o fornecedor por endereço e chave, e parâmetros. |
