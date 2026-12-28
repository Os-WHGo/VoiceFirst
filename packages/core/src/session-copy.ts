/** Learner-facing copy of the offline session engine in the six known languages.
 * Original, unreviewed drafts (2026-10-23). Calm, literal and gender-neutral wording; no streaks, no shaming.
 */
import type {LocalizedText} from './course.js';
import type {TargetLanguage} from './types.js';

const L=(en:string,fr:string,es:string,pt:string,de:string,it:string):LocalizedText=>({'en-CA':en,'fr-CA':fr,es,'pt-BR':pt,de,it});
/** Name of each target language written in each known language: languageNameIn[known][target]. */
export const languageNameIn:Readonly<Record<TargetLanguage,Readonly<Record<TargetLanguage,string>>>>={
 'en-CA':{'en-CA':'English','fr-CA':'French',es:'Spanish','pt-BR':'Brazilian Portuguese',de:'German',it:'Italian'},
 'fr-CA':{'en-CA':'anglais','fr-CA':'français',es:'espagnol','pt-BR':'portugais brésilien',de:'allemand',it:'italien'},
 es:{'en-CA':'inglés','fr-CA':'francés',es:'español','pt-BR':'portugués brasileño',de:'alemán',it:'italiano'},
 'pt-BR':{'en-CA':'inglês','fr-CA':'francês',es:'espanhol','pt-BR':'português brasileiro',de:'alemão',it:'italiano'},
 de:{'en-CA':'Englisch','fr-CA':'Französisch',es:'Spanisch','pt-BR':'brasilianisches Portugiesisch',de:'Deutsch',it:'Italienisch'},
 it:{'en-CA':'inglese','fr-CA':'francese',es:'spagnolo','pt-BR':'portoghese brasiliano',de:'tedesco',it:'italiano'},
};
export const sessionCopy={
 listen:L('Listen to the phrase.','Écoute la phrase.','Escucha la frase.','Ouça a frase.','Hör dir den Satz an.','Ascolta la frase.'),
 continueWhenReady:L('When you are ready, continue.','Quand tu veux, continue.','Cuando quieras, continúa.','Quando quiser, continue.','Wenn du so weit bist, mach weiter.','Quando vuoi, continua.'),
 listenModel:L('Listen to the model.','Écoute le modèle.','Escucha el modelo.','Ouça o modelo.','Hör dir das Beispiel an.','Ascolta il modello.'),
 repeatNow:L('Now repeat it at your own pace.','Maintenant, répète-le à ton rythme.','Ahora repítelo a tu ritmo.','Agora repita no seu ritmo.','Sprich es jetzt in deinem Tempo nach.','Ora ripetilo con calma.'),
 meaning:L('Meaning: {meaning}.','Sens : {meaning}.','Significado: {meaning}.','Significado: {meaning}.','Bedeutung: {meaning}.','Significato: {meaning}.'),
 sayIt:L('Say it in {language}.','Dis-le en {language}.','Dilo en {language}.','Diga em {language}.','Sag es auf {language}.','Dillo in {language}.'),
 situation:L('Situation: {goal}.','Situation : {goal}.','Situación: {goal}.','Situação: {goal}.','Situation: {goal}.','Situazione: {goal}.'),
 withoutModel:L('Say what you would say, without the model.','Dis ce que tu dirais, sans le modèle.','Di lo que dirías, sin el modelo.','Diga o que você diria, sem o modelo.','Sag, was du sagen würdest, ohne Beispiel.','Di’ cosa diresti, senza il modello.'),
 listenPerson:L('Listen to the other person.','Écoute l’autre personne.','Escucha a la otra persona.','Ouça a outra pessoa.','Hör der anderen Person zu.','Ascolta l’altra persona.'),
 answerSituation:L('Answer as you would in this situation.','Réponds comme tu le ferais dans cette situation.','Responde como lo harías en esta situación.','Responda como você faria nesta situação.','Antworte so, wie du es in dieser Situation tun würdest.','Rispondi come faresti in questa situazione.'),
 untimed:L('There is no time limit.','Il n’y a pas de limite de temps.','No hay límite de tiempo.','Não há limite de tempo.','Es gibt kein Zeitlimit.','Non c’è limite di tempo.'),
 timed:L('I will wait about {seconds} seconds; you can ask for more time.','J’attendrai environ {seconds} secondes; tu peux demander plus de temps.','Esperaré unos {seconds} segundos; puedes pedir más tiempo.','Vou esperar uns {seconds} segundos; você pode pedir mais tempo.','Ich warte etwa {seconds} Sekunden; du kannst um mehr Zeit bitten.','Aspetterò circa {seconds} secondi; puoi chiedere più tempo.'),
 tryAgain:L('Let’s try that once more.','Essayons encore une fois.','Intentémoslo una vez más.','Vamos tentar mais uma vez.','Versuchen wir es noch einmal.','Proviamo ancora una volta.'),
 hint:L('Hint: it starts with {start}','Indice : ça commence par {start}','Pista: empieza con {start}','Dica: começa com {start}','Tipp: Es beginnt mit {start}','Suggerimento: inizia con {start}'),
 model:L('Here is one possible answer. Listen, then try it yourself.','Voici une réponse possible. Écoute, puis essaie.','Esta es una respuesta posible. Escucha y luego inténtalo.','Aqui está uma resposta possível. Ouça e depois tente.','Hier ist eine mögliche Antwort. Hör zu und versuch es dann selbst.','Ecco una possibile risposta. Ascolta, poi prova tu.'),
 laterAgain:L('We will come back to this later. That is a normal part of learning.','Nous y reviendrons plus tard. Cela fait partie de l’apprentissage.','Volveremos a esto más tarde. Es parte normal del aprendizaje.','Voltaremos a isso mais tarde. Isso faz parte do aprendizado.','Wir kommen später darauf zurück. Das gehört zum Lernen dazu.','Ci torneremo più tardi. Fa parte dell’apprendimento.'),
 stepBack:L('First, a short step back: listen to the model and repeat it.','D’abord, un petit retour : écoute le modèle et répète-le.','Primero, un pequeño paso atrás: escucha el modelo y repítelo.','Primeiro, um pequeno passo atrás: ouça o modelo e repita.','Zuerst ein kleiner Schritt zurück: Hör dir das Beispiel an und sprich es nach.','Prima, un piccolo passo indietro: ascolta il modello e ripetilo.'),
 next:L('Next: {goal}.','Ensuite : {goal}.','A continuación: {goal}.','A seguir: {goal}.','Als Nächstes: {goal}.','Ora: {goal}.'),
 orientation:L('We are working on: {goal}. Activity {n} of {total}.','Nous travaillons : {goal}. Activité {n} sur {total}.','Estamos trabajando en: {goal}. Actividad {n} de {total}.','Estamos praticando: {goal}. Atividade {n} de {total}.','Wir üben gerade: {goal}. Aufgabe {n} von {total}.','Stiamo lavorando su: {goal}. Attività {n} di {total}.'),
 allDone:L('All planned activities are done.','Toutes les activités prévues sont terminées.','Todas las actividades previstas están hechas.','Todas as atividades previstas foram feitas.','Alle geplanten Aufgaben sind erledigt.','Tutte le attività previste sono concluse.'),
 paused:L('Paused. Nothing is lost; resume whenever you want.','En pause. Rien n’est perdu; reprends quand tu veux.','En pausa. No se pierde nada; continúa cuando quieras.','Pausado. Nada se perde; continue quando quiser.','Pausiert. Nichts geht verloren; mach weiter, wann du willst.','In pausa. Non si perde nulla; riprendi quando vuoi.'),
 stillPaused:L('The lesson is paused; resume to continue.','La leçon est en pause; reprends pour continuer.','La lección está en pausa; reanúdala para seguir.','A lição está pausada; retome para continuar.','Die Lektion ist pausiert; setze sie fort, um weiterzumachen.','La lezione è in pausa; riprendila per continuare.'),
 moreTime:L('Take your time. I will wait.','Prends ton temps. J’attends.','Tómate tu tiempo. Te espero.','Não tenha pressa. Eu espero.','Lass dir Zeit. Ich warte.','Prenditi il tuo tempo. Aspetto.'),
 noRush:L('No rush. Answer when you are ready, ask to hear it again, or skip.','Rien ne presse. Réponds quand tu veux, demande de réécouter ou passe.','Sin prisa. Responde cuando quieras, pide escucharlo otra vez o sáltalo.','Sem pressa. Responda quando quiser, peça para ouvir de novo ou pule.','Keine Eile. Antworte, wann du willst, lass es dir noch einmal vorspielen oder überspringe es.','Nessuna fretta. Rispondi quando vuoi, chiedi di riascoltare o salta.'),
 skipped:L('Skipped, without penalty.','Passé, sans pénalité.','Saltado, sin penalización.','Pulado, sem penalidade.','Übersprungen, ohne Nachteil.','Saltato, senza penalità.'),
 notHeard:L('Okay. Repeat it or type it when you are ready.','D’accord. Répète-le ou écris-le quand tu veux.','De acuerdo. Repítelo o escríbelo cuando quieras.','Tudo bem. Repita ou digite quando quiser.','In Ordnung. Wiederhole es oder tippe es ein, wann du willst.','Va bene. Ripetilo o scrivilo quando vuoi.'),
 noCorrections:L('There are no pending corrections.','Il n’y a pas de corrections en attente.','No hay correcciones pendientes.','Não há correções pendentes.','Es gibt keine offenen Korrekturen.','Non ci sono correzioni in sospeso.'),
 chooseMeaning:L('Choose what the person means.','Choisis ce que la personne veut dire.','Elige lo que quiere decir la persona.','Escolha o que a pessoa quer dizer.','Wähle, was die Person meint.','Scegli che cosa intende la persona.'),
 notThis:L('Hint: it is not {option}.','Indice : ce n’est pas {option}.','Pista: no es {option}.','Dica: não é {option}.','Tipp: Es ist nicht {option}.','Suggerimento: non è {option}.'),
 chooseOne:L('Please choose one of the options, or skip.','Choisis une des options, ou passe.','Elige una de las opciones o sáltala.','Escolha uma das opções ou pule.','Wähle eine der Optionen oder überspringe sie.','Scegli una delle opzioni oppure salta.'),
 oneAnswer:L('One correct answer: {answer}.','Une réponse correcte : {answer}.','Una respuesta correcta: {answer}.','Uma resposta correta: {answer}.','Eine richtige Antwort: {answer}.','Una risposta corretta: {answer}.'),
 goal:L('Today’s goal: {goals}. {total} short activities.','Objectif du jour : {goals}. {total} courtes activités.','Objetivo de hoy: {goals}. {total} actividades cortas.','Objetivo de hoje: {goals}. {total} atividades curtas.','Ziel für heute: {goals}. {total} kurze Aufgaben.','Obiettivo di oggi: {goals}. {total} brevi attività.'),
 goalOne:L('Today’s goal: {goals}. 1 short activity.','Objectif du jour : {goals}. 1 courte activité.','Objetivo de hoy: {goals}. 1 actividad corta.','Objetivo de hoje: {goals}. 1 atividade curta.','Ziel für heute: {goals}. 1 kurze Aufgabe.','Obiettivo di oggi: {goals}. 1 breve attività.'),
 sumPracticedOne:L('You practised 1 activity on: {goals}.','Tu as pratiqué 1 activité sur : {goals}.','Practicaste 1 actividad sobre: {goals}.','Você praticou 1 atividade sobre: {goals}.','Du hast 1 Aufgabe geübt zu: {goals}.','Hai fatto 1 attività su: {goals}.'),
 sumOnRequestOne:L('1 correction is available when you ask for it.','1 correction est disponible quand tu la demandes.','Hay 1 corrección disponible cuando la pidas.','Há 1 correção disponível quando você pedir.','1 Korrektur steht bereit, wenn du sie anforderst.','C’è 1 correzione disponibile quando la chiedi.'),
 sumPracticed:L('You practised {count} activities on: {goals}.','Tu as pratiqué {count} activités sur : {goals}.','Practicaste {count} actividades sobre: {goals}.','Você praticou {count} atividades sobre: {goals}.','Du hast {count} Aufgaben geübt zu: {goals}.','Hai fatto {count} attività su: {goals}.'),
 sumOutcomes:L('Without help: {independent}. After a retry or with help: {assisted}. To review: {notAchieved}.','Sans aide : {independent}. Après un nouvel essai ou avec de l’aide : {assisted}. À revoir : {notAchieved}.','Sin ayuda: {independent}. Tras reintentar o con ayuda: {assisted}. Para repasar: {notAchieved}.','Sem ajuda: {independent}. Depois de tentar de novo ou com ajuda: {assisted}. Para revisar: {notAchieved}.','Ohne Hilfe: {independent}. Nach einem neuen Versuch oder mit Hilfe: {assisted}. Zum Wiederholen: {notAchieved}.','Senza aiuto: {independent}. Dopo un nuovo tentativo o con aiuto: {assisted}. Da ripassare: {notAchieved}.'),
 sumNotCounted:L('Not counted (unclear audio or skipped): {count}.','Non compté (audio peu clair ou passé) : {count}.','Sin contar (audio poco claro u omitido): {count}.','Não contado (áudio pouco claro ou pulado): {count}.','Nicht gezählt (unklarer Ton oder übersprungen): {count}.','Non contato (audio poco chiaro o saltato): {count}.'),
 sumNextReview:L('Next suggested review: {date}.','Prochaine révision suggérée : {date}.','Próximo repaso sugerido: {date}.','Próxima revisão sugerida: {date}.','Nächste empfohlene Wiederholung: {date}.','Prossimo ripasso suggerito: {date}.'),
 sumOnRequest:L('{count} corrections are available when you ask for them.','{count} corrections sont disponibles quand tu les demandes.','Hay {count} correcciones disponibles cuando las pidas.','Há {count} correções disponíveis quando você pedir.','{count} Korrekturen stehen bereit, wenn du sie anforderst.','Ci sono {count} correzioni disponibili quando le chiedi.'),
 sumNoClaim:L('This is practice evidence, not a language level or a pronunciation score.','Ce sont des traces de pratique, pas un niveau de langue ni une note de prononciation.','Esto es evidencia de práctica, no un nivel de idioma ni una nota de pronunciación.','Isto é evidência de prática, não um nível de idioma nem uma nota de pronúncia.','Das ist ein Übungsnachweis, kein Sprachniveau und keine Aussprachenote.','Questa è una traccia di pratica, non un livello linguistico né un voto di pronuncia.'),
 sumNothing:L('No activity was completed in this session.','Aucune activité n’a été terminée pendant cette séance.','No se completó ninguna actividad en esta sesión.','Nenhuma atividade foi concluída nesta sessão.','In dieser Sitzung wurde keine Aufgabe abgeschlossen.','In questa sessione non è stata completata nessuna attività.'),
} as const;
export type SessionCopyKey=keyof typeof sessionCopy;
export function sessionText(key:SessionCopyKey,known:TargetLanguage,values:Readonly<Record<string,string|number>>={}):string{
 return sessionCopy[key][known].replace(/\{(\w+)\}/g,(_,name:string)=>name in values?String(values[name]):`{${name}}`);
}
/** Same as sessionText, but uses the `<key>One` singular variant when `count` is exactly 1 and one exists. */
export function sessionCountText(key:SessionCopyKey,known:TargetLanguage,count:number,values:Readonly<Record<string,string|number>>={}):string{
 const one=`${key}One`;
 return sessionText(count===1&&one in sessionCopy?one as SessionCopyKey:key,known,{...values,count});
}
