import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {calculate,supportedInput} from '../energy.mjs';

function prior(bill,energy){
  const b=+bill,k=+energy;
  const rate=(b/k).toFixed(3);
  const peak=Math.round(b*0.12),hvac=Math.round(b*0.09),led=Math.round(b*0.04);
  return {rate:+rate,peak,cool:hvac,lighting:led,total:peak+hvac+led,
    percent:Math.round((peak+hvac+led)/b*100),carbon:Math.round(k*0.25*0.0004)};
}
test('published example and a changed load',()=>{
  assert.deepEqual(calculate('20000','150000'),{rate:.133,peak:2400,cool:1800,lighting:800,total:5000,percent:25,carbon:15});
  assert.deepEqual(calculate('1234','5678'),{rate:.217,peak:148,cool:111,lighting:49,total:308,percent:25,carbon:1});
});
test('64 original-model parity cases, including zero denominators and rounding',()=>{
  for (const bill of ['','0','1','25','99.5','1234','20000','999999999'])
    for (const energy of ['','0','1','9.999','99','5678','150000','700000000'])
      assert.deepEqual(calculate(bill,energy),prior(bill,energy),JSON.stringify([bill,energy]));
});

test('Fictional shared-meter overlap is static, distinct from the fixed 25% model, and translated',()=>{
  const baseline=150000,cooling=12000,scheduling=9000,overlap=3000;
  const distinct=cooling+scheduling-overlap;
  assert.equal(distinct,18000);
  assert.equal(cooling+scheduling,21000);
  assert.equal(distinct/baseline,.12);
  assert.equal(calculate('20000','150000').percent,25);
  const expected=[
    ['index.html','12,000 + 9,000 − 3,000 = 18,000','18,000 ÷ 150,000 = 12%','21,000 kWh','25%'],
    ['index-pt-br.html','12.000 + 9.000 − 3.000 = 18.000','18.000 ÷ 150.000 = 12%','21.000 kWh','25%'],
    ['index-es.html','12.000 + 9.000 − 3.000 = 18.000','18.000 ÷ 150.000 = 12%','21.000 kWh','25%'],
    ['index-fr.html','12 000 + 9 000 − 3 000 = 18 000','18 000 ÷ 150 000 = 12 %','21 000 kWh','25 %'],
    ['index-de.html','12.000 + 9.000 − 3.000 = 18.000','18.000 ÷ 150.000 = 12 %','21.000 kWh','25 %']
  ];
  for(const [file,math,ratio,naive,model] of expected){
    const html=readFileSync(new URL('../'+file,import.meta.url),'utf8');
    const matches=[...html.matchAll(/<section aria-labelledby="energy-overlap-example">([\s\S]*?)<\/section>/g)];
    assert.equal(matches.length,1,file);
    const section=matches[0][1],formula=section.match(/<p data-overlap-formula>([^<]+)<\/p>/)[1];
    assert.ok(formula.includes(math)&&formula.includes(ratio)&&formula.includes(naive),file);
    assert.ok(section.match(/<p data-overlap-limit>([^<]+)<\/p>/)[1].includes(model),file);
    assert.ok(section.includes('id="energy-overlap-example" tabindex="-1"'),file);
    assert.doesNotMatch(section,/<(?:a|form|input|script|iframe|button|select|textarea)\b/i,file);
  }
});


test('Average billed cost and independent energy assumption are disclosed in every locale',()=>{
  const fragments={
  "en": [
    "bill divided by kWh",
    "not the marginal tariff",
    "without reducing total kWh",
    "independent 25% energy-reduction",
    "demand charges",
    "metered consumption"
  ],
  "pt-BR": [
    "conta dividida pelos kWh",
    "não a tarifa marginal",
    "sem diminuir o total de kWh",
    "premissa independente de redução de 25%",
    "cobranças de demanda",
    "consumo medido"
  ],
  "es": [
    "factura dividida por los kWh",
    "no la tarifa marginal",
    "sin disminuir el total de kWh",
    "supuesto independiente de un 25%",
    "cargos por demanda",
    "consumo medido"
  ],
  "fr": [
    "facture divisée par les kWh",
    "non au tarif marginal",
    "sans diminuer le nombre total de kWh",
    "hypothèse indépendante de réduction de 25 %",
    "frais de puissance",
    "consommation mesurée"
  ],
  "de": [
    "Rechnung geteilt durch die kWh",
    "nicht aus dem Grenzpreis",
    "ohne die Gesamt-kWh zu verringern",
    "unabhängige Annahme von 25 %",
    "Leistungspreise",
    "gemessenen Verbrauch"
  ]
};
  const labels={
  "en": "Average billed cost per kWh",
  "pt-BR": "Custo médio faturado por kWh",
  "es": "Coste medio facturado por kWh",
  "fr": "Coût moyen facturé par kWh",
  "de": "Durchschnittliche abgerechnete Kosten je kWh"
};
  for(const [lang,words] of Object.entries(fragments)){
    const file=lang==='en'?'index.html':'index-'+lang.toLowerCase()+'.html';
    const html=readFileSync(new URL('../'+file,import.meta.url),'utf8');
    const notes=[...html.matchAll(/<p class="muted" id="model-note">([^<]+)<\/p>/g)];
    assert.equal(notes.length,1,lang);
    for(const word of words) assert.ok(notes[0][1].includes(word),lang+': '+word);
    assert.ok(html.indexOf('id="model-note"')<html.indexOf('id="analyze"'),lang);
    assert.match(html,/<button id="analyze" type="button" aria-controls="out" aria-describedby="model-note"/);
    const result=JSON.parse(html.match(/<script id="result-copy" type="application\/json">([^<]+)<\/script>/)[1]);
    assert.equal(result.rate,labels[lang]);
  }
});

test('Bill-savings component and carbon rounding are explicit and remain numerically unchanged in five locales',()=>{
  assert.deepEqual(calculate('10','1000'),{rate:.01,peak:1,cool:1,lighting:0,total:2,percent:20,carbon:0});
  assert.deepEqual(calculate('4','1000'),{rate:.004,peak:0,cool:0,lighting:0,total:0,percent:0,carbon:0});
  assert.equal(calculate('10','5000').carbon,1);
  const expected={
  "en": "Each bill-saving component is rounded to whole USD before summing; the displayed percentage is the rounded total divided by the bill, then rounded to a whole percent. A fictional USD 10 bill gives USD 1 + 1 + 0 = USD 2 (20%), not 25%. CO₂ reduction is independently rounded to whole tonnes.",
  "pt-BR": "Cada componente de economia na conta é arredondado para dólares inteiros (USD) antes da soma; a porcentagem exibida é o total arredondado dividido pela conta, depois arredondado para um percentual inteiro. Uma conta fictícia de USD 10 resulta em USD 1 + 1 + 0 = USD 2 (20%), não 25%. A redução de CO₂ é arredondada separadamente para toneladas inteiras.",
  "es": "Cada componente de ahorro en la factura se redondea a dólares enteros (USD) antes de sumarlos; el porcentaje mostrado es el total redondeado dividido por la factura y luego redondeado a un porcentaje entero. Una factura ficticia de USD 10 da USD 1 + 1 + 0 = USD 2 (20%), no 25%. La reducción de CO₂ se redondea por separado a toneladas enteras.",
  "fr": "Chaque composante d’économie sur la facture est arrondie au dollar entier (USD) avant addition ; le pourcentage affiché correspond au total arrondi divisé par la facture, puis arrondi au pourcentage entier. Une facture fictive de 10 USD donne 1 + 1 + 0 = 2 USD (20 %), et non 25 %. La réduction de CO₂ est arrondie séparément à la tonne entière.",
  "de": "Jede Einsparkomponente der Rechnung wird vor dem Addieren auf ganze US-Dollar gerundet; der angezeigte Prozentsatz ergibt sich aus der gerundeten Summe geteilt durch die Rechnung und wird auf einen ganzen Prozentwert gerundet. Eine fiktive Rechnung von 10 USD ergibt 1 + 1 + 0 = 2 USD (20 %), nicht 25 %. Die CO₂-Minderung wird separat auf ganze Tonnen gerundet."
};
  for(const [lang,words] of Object.entries(expected)){
    const file=lang==='en'?'index.html':'index-'+lang.toLowerCase()+'.html';
    const html=readFileSync(new URL('../'+file,import.meta.url),'utf8');
    const notes=[...html.matchAll(/<p class="muted" id="model-note">([^<]+)<\/p>/g)];
    assert.equal(notes.length,1,lang);
    assert.ok(notes[0][1].includes(words),lang);
    assert.match(html,/<button id="analyze" type="button" aria-controls="out" aria-describedby="model-note"/);
  }
});

const validationContract={
  "en": [
    "Use nonnegative bill and consumption values within the calculator’s numeric range. Blank inputs are treated as zero in this illustration, not proof that no bill or consumption exists. Credits or net generation with negative values are outside this model.",
    "Check the monthly bill and consumption: use nonnegative numbers within the calculator’s range. No estimate was generated.",
    "Review a separate fictional budget comparison; recorded spending is not estimated savings. Compare the same billing period and included charges. No energy inputs are transferred.",
    "Review the Cloud Budget Guard example"
  ],
  "pt-BR": [
    "Use valores não negativos para conta e consumo, dentro da faixa numérica da calculadora. Campos vazios são tratados como zero nesta ilustração, não como prova de ausência de conta ou consumo. Créditos ou geração líquida com valores negativos estão fora deste modelo.",
    "Confira a conta mensal e o consumo: use números não negativos dentro da faixa da calculadora. Nenhuma estimativa foi gerada.",
    "Revise uma comparação fictícia de orçamento separada; gasto registrado não é economia estimada. Compare o mesmo período de faturamento e as cobranças incluídas. Nenhuma entrada de energia é transferida.",
    "Veja o exemplo do Cloud Budget Guard"
  ],
  "es": [
    "Utiliza valores no negativos de factura y consumo dentro del intervalo numérico de la calculadora. Los campos vacíos se tratan como cero en esta ilustración, no como prueba de que no haya factura o consumo. Los créditos o la generación neta con valores negativos quedan fuera de este modelo.",
    "Comprueba la factura mensual y el consumo: utiliza números no negativos dentro del intervalo de la calculadora. No se generó ninguna estimación.",
    "Revisa una comparación ficticia de presupuesto independiente; el gasto registrado no es el ahorro estimado. Compara el mismo periodo de facturación y los cargos incluidos. No se transfieren datos de energía.",
    "Consulta el ejemplo de Cloud Budget Guard"
  ],
  "fr": [
    "Utilisez des valeurs de facture et de consommation positives ou nulles, dans la plage numérique du calculateur. Les champs vides valent zéro dans cette illustration, sans prouver l’absence de facture ou de consommation. Les crédits ou la production nette avec des valeurs négatives sont hors du modèle.",
    "Vérifiez la facture mensuelle et la consommation : utilisez des nombres positifs ou nuls dans la plage du calculateur. Aucune estimation n’a été générée.",
    "Examinez une comparaison budgétaire fictive distincte ; les dépenses enregistrées ne sont pas les économies estimées. Comparez la même période de facturation et les frais inclus. Aucune donnée d’énergie n’est transférée.",
    "Voir l’exemple Cloud Budget Guard"
  ],
  "de": [
    "Verwenden Sie nicht negative Werte für Rechnung und Verbrauch innerhalb des Zahlenbereichs des Rechners. Leere Eingaben werden in diesem Beispiel als null behandelt; sie belegen nicht, dass keine Rechnung oder kein Verbrauch vorliegt. Gutschriften oder Nettoerzeugung mit negativen Werten liegen außerhalb dieses Modells.",
    "Prüfen Sie Monatsrechnung und Verbrauch: Verwenden Sie nicht negative Zahlen innerhalb des Rechenbereichs. Es wurde keine Schätzung erstellt.",
    "Prüfen Sie einen separaten fiktiven Budgetvergleich; erfasste Ausgaben sind keine geschätzten Einsparungen. Vergleichen Sie denselben Abrechnungszeitraum und enthaltene Gebühren. Es werden keine Energieeingaben übertragen.",
    "Das Beispiel Cloud Budget Guard ansehen"
  ]
};
test('nonnegative finite input boundary and five localized guard and native budget contracts',()=>{
 for(const v of ['','0','1','99.5','999999999',String(Number.MAX_SAFE_INTEGER)])assert.equal(supportedInput(v),true,v);
 for(const v of ['-1','-0.01','Infinity','NaN','1e309',String(Number.MAX_SAFE_INTEGER+1)])assert.equal(supportedInput(v),false,v);
 assert.equal(supportedInput('',true),false);
 for(const [lang,[note,invalid,budgetNote,budgetLink]] of Object.entries(validationContract)){
   const file=lang==='en'?'index.html':'index-'+lang.toLowerCase()+'.html';
   const h=readFileSync(new URL('../'+file,import.meta.url),'utf8');
   const target='https://ziontechgroup.com/cloud-budget-guard/'+(lang==='en'?'':(lang==='pt-BR'?'pt':lang)+'/');
   assert.ok(h.includes(note),lang);
   assert.equal(JSON.parse(h.match(/<script id="result-copy" type="application\/json">([^<]+)<\/script>/)[1]).invalid,invalid,lang);
   assert.ok(h.includes('<p id="budget-note">'+budgetNote+'</p>'),lang);
   assert.ok(h.includes('<a id="budget-link" lang="'+lang+'" hreflang="'+lang+'" href="'+target+'" aria-describedby="budget-note">'+budgetLink+'</a>'),lang);
   assert.equal((h.match(/<a\b/g)||[]).length,10,lang);
 }
});
