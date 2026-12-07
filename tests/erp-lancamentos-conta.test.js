// Importar lançamentos do ERP: sem "Conta no sistema" não há lista nem gravação (antes o banco recusava com "invalid input syntax for type uuid")
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ler = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('a conta do sistema é obrigatória em toda a importação do ERP', () => {
  const s = ler('js/lib/erp-lancamentos.js');
  assert.match(s, /const contaOk = \(\) => !!contaId && contas\.some\(c => c\.id === contaId\)/);
  assert.match(s, /function desenhar\(\) \{\s*if \(!contaOk\(\)\) \{ props = \[\];/, 'sem conta a lista some e o Gravar fica desabilitado');
  assert.match(s, /if \(!contaOk\(\)\) \{ desenhar\(\); return; \}\s*const btn = \$\('#ok'/, 'o Gravar confere a conta antes de enviar');
  assert.match(s, /if \(!contaOk\(\)\) contaId = '';/, 'conta lembrada que não existe mais é descartada');
  assert.match(s, /function contaDoRelatorio\(banco, contas, lembradas\) \{\s*if \(!banco\) return '';/, 'relatório sem banco não deduz nem lembra conta');
  assert.match(s, /O relatório não informa o <strong>banco<\/strong>/, 'aviso de relatório com todas as contas juntas');
});

test('o banco do relatório é lido ao lado do rótulo ou na mesma célula', () => {
  assert.match(ler('js/lib/erp-extrato.js'), /depois\(\/\^banco:\?\$\/\) \|\| bancoJunto\(\)/);
});
