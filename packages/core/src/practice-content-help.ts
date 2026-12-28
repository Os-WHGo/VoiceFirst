/** Explanatory help for the optional practice content, in the learner's known (native) language.
 * The Spanish source text stays in regional-variants.ts and pragmatics.ts; this file holds the other five languages.
 * Original, unreviewed drafts (2026-12-27). The phrases being explained (sentences, utterances, clarification lines)
 * are NOT translated: they are the language being studied.
 */
import type {TargetLanguage} from './types.js';
import {regionalSituations,type LanguageVariant} from './regional-variants.js';
import {pragmaticsScenarios,type PragmaticsScenario} from './pragmatics.js';

type Others=Readonly<Record<Exclude<TargetLanguage,'es'>,string>>;
const O=(en:string,fr:string,pt:string,de:string,it:string):Others=>({'en-CA':en,'fr-CA':fr,'pt-BR':pt,de,it});

const intents:Readonly<Record<string,Others>>={
 'en-find-public-facilities':O('Ask where the toilets are in a public place','Demander où sont les toilettes dans un lieu public','Perguntar onde fica o banheiro em um lugar público','Fragen, wo die Toiletten an einem öffentlichen Ort sind','Chiedere dove sono i bagni in un luogo pubblico'),
 'en-find-elevator':O('Ask where the lift or elevator is in a building','Demander où est l’ascenseur dans un immeuble','Perguntar onde fica o elevador em um prédio','Fragen, wo der Aufzug in einem Gebäude ist','Chiedere dov’è l’ascensore in un edificio'),
 'en-takeaway-meal':O('Order a meal to take away','Commander un repas à emporter','Pedir uma refeição para viagem','Ein Essen zum Mitnehmen bestellen','Ordinare un pasto da asporto'),
 'fr-find-parking':O('Ask where there is a car park nearby','Demander où se trouve un stationnement à proximité','Perguntar onde há um estacionamento por perto','Fragen, wo in der Nähe ein Parkplatz ist','Chiedere dove c’è un parcheggio vicino'),
 'fr-convenience-shop':O('Ask for a small shop that sells everyday items','Demander une petite boutique d’articles du quotidien','Perguntar por uma lojinha de artigos do dia a dia','Nach einem kleinen Laden für Dinge des Alltags fragen','Chiedere di un piccolo negozio di articoli di uso quotidiano'),
};

const usageNotes:Readonly<Record<string,Partial<Record<LanguageVariant,Others>>>>={
 'en-find-public-facilities':{
  'en-CA':O('Washroom is especially common in Canada, though other words are understood too.','Washroom est particulièrement courant au Canada, mais les autres mots sont aussi compris.','Washroom é especialmente comum no Canadá, embora outras formas também sejam entendidas.','Washroom ist in Kanada besonders üblich, andere Wörter werden aber auch verstanden.','Washroom è particolarmente comune in Canada, anche se si capiscono pure le altre forme.'),
  'en-US':O('Restroom is common for public places in the United States.','Restroom est fréquent dans les lieux publics aux États-Unis.','Restroom é frequente em estabelecimentos públicos dos Estados Unidos.','Restroom ist in öffentlichen Einrichtungen in den USA verbreitet.','Restroom è frequente nei locali pubblici degli Stati Uniti.'),
  'en-GB':O('Toilets is usual on signs and in public places in the United Kingdom.','Toilets est habituel sur les panneaux et dans les lieux publics au Royaume-Uni.','Toilets é comum em placas e lugares públicos do Reino Unido.','Toilets ist im Vereinigten Königreich auf Schildern und an öffentlichen Orten üblich.','Toilets è comune nella segnaletica e nei luoghi pubblici del Regno Unito.'),
 },
 'en-find-elevator':{
  'en-CA':O('Elevator is usual in Canada and the United States.','Elevator est habituel au Canada et aux États-Unis.','Elevator é comum no Canadá e nos Estados Unidos.','Elevator ist in Kanada und den USA üblich.','Elevator è comune in Canada e negli Stati Uniti.'),
  'en-US':O('Elevator is the usual American form.','Elevator est la forme américaine habituelle.','Elevator é a forma americana habitual.','Elevator ist die übliche amerikanische Form.','Elevator è la forma americana abituale.'),
  'en-GB':O('Lift is usual in the United Kingdom; elevator is understood too.','Lift est habituel au Royaume-Uni; elevator est aussi compris.','Lift é comum no Reino Unido; elevator também é entendido.','Lift ist im Vereinigten Königreich üblich; elevator wird auch verstanden.','Lift è comune nel Regno Unito; si capisce anche elevator.'),
 },
 'en-takeaway-meal':{
  'en-CA':O('Takeout is a common North American word, also in Canada; to go is used too.','Takeout est un mot nord-américain courant, aussi au Canada; to go s’emploie aussi.','Takeout é uma palavra norte-americana comum também no Canadá; to go também se usa.','Takeout ist ein gängiges nordamerikanisches Wort, auch in Kanada; to go ist ebenfalls üblich.','Takeout è una parola nordamericana comune anche in Canada; si usa anche to go.'),
  'en-US':O('To go is common in the United States and is also heard in Canada.','To go est courant aux États-Unis et s’entend aussi au Canada.','To go é corrente nos Estados Unidos e também se ouve no Canadá.','To go ist in den USA gängig und auch in Kanada zu hören.','To go è comune negli Stati Uniti e si sente anche in Canada.'),
  'en-GB':O('To take away and takeaway are common British uses; speakers vary.','To take away et takeaway sont des usages britanniques courants; cela varie selon les personnes.','To take away e takeaway são usos britânicos comuns; há variação entre falantes.','To take away und takeaway sind gängige britische Formen; das variiert je nach Person.','To take away e takeaway sono usi britannici comuni; varia da persona a persona.'),
 },
 'fr-find-parking':{
  'fr-CA':O('Stationnement for the place is common in Quebec and French-speaking Canada; the word has other meanings as well.','Stationnement pour désigner le lieu est fréquent au Québec et au Canada francophone; le mot a aussi d’autres sens.','Stationnement para o lugar é um uso frequente no Quebec e no Canadá francófono; a palavra também tem outros sentidos.','Stationnement für den Ort ist in Québec und im französischsprachigen Kanada häufig; das Wort hat auch andere Bedeutungen.','Stationnement per il luogo è un uso frequente in Québec e nel Canada francofono; la parola ha anche altri significati.'),
  'fr-FR':O('Parking is common in France, though parc de stationnement is also correct and often recommended.','Parking est courant en France, mais parc de stationnement est aussi correct et souvent recommandé.','Parking é corrente na França, embora parc de stationnement também seja válido e muitas vezes recomendado.','Parking ist in Frankreich gängig, parc de stationnement ist aber auch richtig und wird oft empfohlen.','Parking è comune in Francia, anche se parc de stationnement è corretto e spesso consigliato.'),
 },
 'fr-convenience-shop':{
  'fr-CA':O('In Quebec, dépanneur names a small shop for everyday items, with long opening hours.','Au Québec, dépanneur désigne une petite boutique d’articles courants, ouverte tard.','No Quebec, dépanneur é uma lojinha de artigos do dia a dia, com horário estendido.','In Québec ist ein dépanneur ein kleiner Laden für Dinge des Alltags mit langen Öffnungszeiten.','In Québec dépanneur indica un piccolo negozio di articoli comuni, con orario prolungato.'),
  'fr-FR':O('Petite épicerie describes a small food shop; it does not always offer exactly the same services as a dépanneur.','Petite épicerie désigne un petit commerce d’alimentation; il n’offre pas toujours les mêmes services qu’un dépanneur.','Petite épicerie descreve uma pequena mercearia; nem sempre oferece os mesmos serviços que um dépanneur.','Petite épicerie bezeichnet ein kleines Lebensmittelgeschäft; es bietet nicht immer genau dasselbe wie ein dépanneur.','Petite épicerie indica un piccolo negozio di alimentari; non offre sempre gli stessi servizi di un dépanneur.'),
 },
};

type PragmaticsHelpField='literal'|'possibleMeaning'|'observableCue'|'uncertainty';
const pragmatics:Readonly<Record<string,Readonly<Record<PragmaticsHelpField,Others>>>>={
 'late-sarcasm-es':{
  literal:O('The sentence praises punctuality.','La phrase fait l’éloge de la ponctualité.','A frase elogia a pontualidade.','Der Satz lobt die Pünktlichkeit.','La frase loda la puntualità.'),
  possibleMeaning:O('If someone arrived late, it could be sarcastic criticism.','Si quelqu’un est arrivé en retard, ce pourrait être une critique sarcastique.','Se alguém chegou atrasado, pode ser uma crítica sarcástica.','Wenn jemand zu spät kam, könnte es sarkastische Kritik sein.','Se qualcuno è arrivato in ritardo, potrebbe essere una critica sarcastica.'),
  observableCue:O('The person arrived thirty minutes after the agreed time.','La personne est arrivée trente minutes après l’heure prévue.','A pessoa chegou trinta minutos depois do horário combinado.','Die Person kam dreißig Minuten nach der vereinbarten Zeit.','La persona è arrivata trenta minuti dopo l’ora concordata.'),
  uncertainty:O('Without knowing the tone and the relationship, it could also be a friendly joke.','Sans connaître le ton et la relation, ce pourrait aussi être une blague amicale.','Sem conhecer o tom e a relação, também pode ser uma brincadeira amigável.','Ohne Tonfall und Beziehung zu kennen, könnte es auch ein freundlicher Scherz sein.','Senza conoscere il tono e il rapporto, potrebbe anche essere uno scherzo amichevole.'),
 },
 'chile-cachaste':{
  literal:O('In Chile it can mean “did you understand?”','Au Chili, cela peut vouloir dire « tu as compris? »','No Chile pode significar “entendeu?”','In Chile kann es „Hast du verstanden?“ bedeuten.','In Cile può significare «hai capito?»'),
  possibleMeaning:O('It could be a friendly question to check understanding.','Ce pourrait être une question amicale pour vérifier la compréhension.','Pode ser uma pergunta amigável para confirmar a compreensão.','Es könnte eine freundliche Frage sein, um das Verständnis zu prüfen.','Potrebbe essere una domanda amichevole per verificare la comprensione.'),
  observableCue:O('The person has just explained how to get somewhere.','La personne vient d’expliquer comment se rendre quelque part.','A pessoa acabou de explicar como chegar a um lugar.','Die Person hat gerade erklärt, wie man irgendwohin kommt.','La persona ha appena spiegato come arrivare in un posto.'),
  uncertainty:O('The tone and the relationship can change how it is received.','Le ton et la relation peuvent changer la façon dont c’est reçu.','O tom e a relação podem mudar como isso é recebido.','Tonfall und Beziehung können ändern, wie es ankommt.','Il tono e il rapporto possono cambiare il modo in cui viene accolta.'),
 },
 'great-timing-en':{
  literal:O('The sentence praises arriving at the right moment.','La phrase fait l’éloge d’être arrivé au bon moment.','A frase elogia ter chegado no momento certo.','Der Satz lobt, im richtigen Moment gekommen zu sein.','La frase loda l’essere arrivati al momento giusto.'),
  possibleMeaning:O('If someone interrupts a difficult moment, it could be ironic.','Si quelqu’un interrompt un moment difficile, ce pourrait être ironique.','Se alguém interrompe um momento complicado, pode ser irônica.','Wenn jemand einen schwierigen Moment unterbricht, könnte es ironisch sein.','Se qualcuno interrompe un momento difficile, potrebbe essere ironica.'),
  observableCue:O('The person arrived during a stressful situation.','La personne est arrivée pendant une situation stressante.','A pessoa chegou durante uma situação estressante.','Die Person kam während einer stressigen Situation.','La persona è arrivata durante una situazione stressante.'),
  uncertainty:O('Without more context, it could be sincere praise.','Sans plus de contexte, ce pourrait être un compliment sincère.','Sem mais contexto, pode ser um elogio sincero.','Ohne mehr Kontext könnte es ein ehrliches Lob sein.','Senza altro contesto, potrebbe essere un complimento sincero.'),
 },
};

/** Intent of a regional situation in the learner's language; falls back to the Spanish source. */
export function regionalIntentIn(situationId:string,language:TargetLanguage):string{
 const s=regionalSituations.find(x=>x.id===situationId);
 if(!s)return '';
 return language==='es'?s.intentEs:intents[situationId]?.[language]??s.intentEs;
}
/** Usage note of one regional example in the learner's language; falls back to the Spanish source. */
export function regionalUsageNoteIn(situationId:string,locale:LanguageVariant,language:TargetLanguage):string{
 const source=regionalSituations.find(x=>x.id===situationId)?.examples.find(e=>e.locale===locale)?.usageNote??'';
 return language==='es'?source:usageNotes[situationId]?.[locale]?.[language]??source;
}
/** Explanatory fields of a pragmatics scenario in the learner's language. The utterance and the clarification
 * line are phrases in the language being studied and are returned unchanged. */
export function pragmaticsHelpIn(scenario:Readonly<Partial<PragmaticsScenario>>&{id:string},language:TargetLanguage):Partial<Pick<PragmaticsScenario,PragmaticsHelpField>>{
 const out:Partial<Pick<PragmaticsScenario,PragmaticsHelpField>>={};
 const help=pragmatics[scenario.id];
 for(const field of ['literal','possibleMeaning','observableCue','uncertainty'] as const){
  const source=scenario[field];
  if(typeof source!=='string')continue;
  out[field]=language==='es'?source:help?.[field]?.[language]??source;
 }
 return out;
}
/** Ids whose help is complete in all five non-Spanish languages (used by tests). */
export const practiceHelpCoverage={
 regional:regionalSituations.map(s=>({id:s.id,intent:!!intents[s.id],notes:s.examples.every(e=>!!usageNotes[s.id]?.[e.locale])})),
 pragmatics:pragmaticsScenarios.map(s=>({id:s.id,complete:!!pragmatics[s.id]})),
};
