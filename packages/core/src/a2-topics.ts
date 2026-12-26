/** A2 functional topics (VoiceFirst map v1, 2026-12-26). Original text written for VoiceFirst.
 * CEFR A2 can-do descriptors are a design reference only: NOT an accredited or certified curriculum.
 * Goals are learner-facing instructions in the learner's known language. `intent` (English) tells authors what the
 * two model phrases must do; the phrases themselves live in a2/<language>.ts.
 */
import type {LocalizedText} from './course.js';

const t=(en:string,fr:string,es:string,pt:string,de:string,it:string):LocalizedText=>({'en-CA':en,'fr-CA':fr,es,'pt-BR':pt,de,it});

export const a2TopicKeys=[
 'last-weekend','yesterday','been-to','used-to','past-trip',
 'plans-tonight','going-to','suggest-plan','change-plans','confirm-plan',
 'rent-apartment','something-broken','bank-account','post-office','haircut',
 'appointment','symptoms-since','medicine-instructions','feel-better','exercise',
 'job-experience','enroll-course','ask-deadline','describe-job','day-off',
 'lost-luggage','missed-train','hotel-problem','lost-way','refund',
 'prefer','opinion-think','agree','disagree-politely','recommend',
 'what-happened','then-after','surprise','compare-past','describe-person',
] as const;
export type A2Topic=(typeof a2TopicKeys)[number];
/** Public name (index.ts): a2-editorial-contract.ts already exports an unrelated A2Topic. */
export type A2LessonTopic=A2Topic;

export const a2TopicGoals:Readonly<Record<A2Topic,LocalizedText>>={
 'last-weekend':t('Say what you did last weekend','Dire ce que tu as fait la fin de semaine passée','Contar qué hiciste el fin de semana pasado','Contar o que você fez no fim de semana passado','Erzählen, was man am letzten Wochenende gemacht hat','Raccontare cosa hai fatto lo scorso fine settimana'),
 yesterday:t('Say what you did yesterday','Dire ce que tu as fait hier','Contar qué hiciste ayer','Contar o que você fez ontem','Erzählen, was man gestern gemacht hat','Raccontare cosa hai fatto ieri'),
 'been-to':t('Say whether you have been somewhere','Dire si tu es déjà allé quelque part','Decir si ya has estado en un lugar','Dizer se você já esteve em um lugar','Sagen, ob man schon einmal irgendwo war','Dire se sei già stato in un posto'),
 'used-to':t('Say what you used to do as a child','Dire ce que tu faisais quand tu étais enfant','Contar qué hacías de niño','Contar o que você fazia quando era criança','Erzählen, was man als Kind gemacht hat','Raccontare cosa facevi da bambino'),
 'past-trip':t('Talk about a past trip','Parler d’un voyage passé','Hablar de un viaje pasado','Falar de uma viagem passada','Über eine frühere Reise sprechen','Parlare di un viaggio passato'),
 'plans-tonight':t('Ask about someone’s plans','Demander à quelqu’un ses projets','Preguntar por los planes de alguien','Perguntar sobre os planos de alguém','Nach den Plänen von jemandem fragen','Chiedere a qualcuno i suoi programmi'),
 'going-to':t('Say what you are going to do','Dire ce que tu vas faire','Decir qué vas a hacer','Dizer o que você vai fazer','Sagen, was man vorhat','Dire cosa farai'),
 'suggest-plan':t('Suggest doing something together','Proposer de faire quelque chose ensemble','Proponer hacer algo juntos','Sugerir fazer algo juntos','Vorschlagen, etwas zusammen zu machen','Proporre di fare qualcosa insieme'),
 'change-plans':t('Change a plan or a time','Changer un plan ou une heure','Cambiar un plan o una hora','Mudar um plano ou um horário','Einen Plan oder eine Uhrzeit ändern','Cambiare un programma o un orario'),
 'confirm-plan':t('Confirm a plan','Confirmer un plan','Confirmar un plan','Confirmar um plano','Eine Verabredung bestätigen','Confermare un appuntamento'),
 'rent-apartment':t('Ask about renting a place','Se renseigner sur un logement à louer','Preguntar por un piso o departamento en alquiler','Perguntar sobre um apartamento para alugar','Nach einer Mietwohnung fragen','Chiedere informazioni su un appartamento in affitto'),
 'something-broken':t('Report that something is broken','Signaler que quelque chose est brisé','Avisar de que algo está roto','Avisar que algo está quebrado','Melden, dass etwas kaputt ist','Segnalare che qualcosa è rotto'),
 'bank-account':t('Ask to open a bank account','Demander à ouvrir un compte bancaire','Pedir abrir una cuenta bancaria','Pedir para abrir uma conta no banco','Ein Bankkonto eröffnen wollen','Chiedere di aprire un conto in banca'),
 'post-office':t('Send a package','Envoyer un colis','Enviar un paquete','Enviar um pacote','Ein Paket verschicken','Spedire un pacco'),
 haircut:t('Ask for a haircut','Demander une coupe de cheveux','Pedir un corte de pelo','Pedir um corte de cabelo','Einen Haarschnitt wünschen','Chiedere un taglio di capelli'),
 appointment:t('Make an appointment','Prendre un rendez-vous','Pedir una cita','Marcar uma consulta','Einen Termin vereinbaren','Prendere un appuntamento'),
 'symptoms-since':t('Say since when you have felt ill','Dire depuis quand tu es malade','Decir desde cuándo te sientes mal','Dizer desde quando você está doente','Sagen, seit wann man krank ist','Dire da quando stai male'),
 'medicine-instructions':t('Ask how to take a medicine','Demander comment prendre un médicament','Preguntar cómo tomar un medicamento','Perguntar como tomar um remédio','Fragen, wie man ein Medikament nimmt','Chiedere come prendere una medicina'),
 'feel-better':t('Say you feel better','Dire que tu te sens mieux','Decir que te sientes mejor','Dizer que você está melhor','Sagen, dass es einem besser geht','Dire che stai meglio'),
 exercise:t('Talk about exercise','Parler de sport','Hablar de hacer ejercicio','Falar sobre fazer exercício','Über Sport sprechen','Parlare di attività fisica'),
 'job-experience':t('Describe your work experience','Décrire ton expérience de travail','Describir tu experiencia laboral','Descrever sua experiência de trabalho','Die eigene Berufserfahrung beschreiben','Descrivere la tua esperienza di lavoro'),
 'enroll-course':t('Sign up for a course','T’inscrire à un cours','Inscribirte en un curso','Se inscrever em um curso','Sich für einen Kurs anmelden','Iscriverti a un corso'),
 'ask-deadline':t('Ask when something is due','Demander pour quand c’est','Preguntar para cuándo es una tarea','Perguntar o prazo de uma tarefa','Nach einer Frist fragen','Chiedere la scadenza di un compito'),
 'describe-job':t('Describe what you do at work','Décrire ce que tu fais au travail','Describir qué haces en el trabajo','Descrever o que você faz no trabalho','Beschreiben, was man bei der Arbeit macht','Descrivere cosa fai al lavoro'),
 'day-off':t('Ask for a day off','Demander un jour de congé','Pedir un día libre','Pedir um dia de folga','Um einen freien Tag bitten','Chiedere un giorno libero'),
 'lost-luggage':t('Report lost luggage','Signaler un bagage perdu','Avisar de que perdiste tu maleta','Avisar que sua mala se perdeu','Verlorenes Gepäck melden','Segnalare un bagaglio perso'),
 'missed-train':t('Say you missed your train or bus','Dire que tu as manqué ton train ou ton autobus','Decir que perdiste el tren o el autobús','Dizer que você perdeu o trem ou o ônibus','Sagen, dass man den Zug oder Bus verpasst hat','Dire che hai perso il treno o l’autobus'),
 'hotel-problem':t('Report a problem in your room','Signaler un problème dans ta chambre','Avisar de un problema en tu habitación','Avisar sobre um problema no seu quarto','Ein Problem im Zimmer melden','Segnalare un problema in camera'),
 'lost-way':t('Say you are lost and ask for help','Dire que tu es perdu et demander de l’aide','Decir que te perdiste y pedir ayuda','Dizer que você está perdido e pedir ajuda','Sagen, dass man sich verlaufen hat, und um Hilfe bitten','Dire che ti sei perso e chiedere aiuto'),
 refund:t('Ask for a refund or exchange','Demander un remboursement ou un échange','Pedir un reembolso o un cambio','Pedir reembolso ou troca','Um Rückerstattung oder Umtausch bitten','Chiedere un rimborso o un cambio'),
 prefer:t('Say what you prefer','Dire ce que tu préfères','Decir qué prefieres','Dizer o que você prefere','Sagen, was man lieber mag','Dire cosa preferisci'),
 'opinion-think':t('Give your opinion','Donner ton opinion','Dar tu opinión','Dar sua opinião','Seine Meinung sagen','Dare la tua opinione'),
 agree:t('Say you agree','Dire que tu es d’accord','Decir que estás de acuerdo','Dizer que você concorda','Zustimmen','Dire che sei d’accordo'),
 'disagree-politely':t('Disagree politely','Exprimer poliment ton désaccord','No estar de acuerdo con cortesía','Discordar com educação','Höflich widersprechen','Dissentire con gentilezza'),
 recommend:t('Recommend something','Recommander quelque chose','Recomendar algo','Recomendar algo','Etwas empfehlen','Consigliare qualcosa'),
 'what-happened':t('Say what happened','Raconter ce qui s’est passé','Contar qué pasó','Contar o que aconteceu','Erzählen, was passiert ist','Raccontare cosa è successo'),
 'then-after':t('Put events in order','Mettre des événements en ordre','Ordenar lo que pasó','Colocar os fatos em ordem','Ereignisse in eine Reihenfolge bringen','Mettere in ordine i fatti'),
 surprise:t('React to news','Réagir à une nouvelle','Reaccionar a una noticia','Reagir a uma notícia','Auf eine Neuigkeit reagieren','Reagire a una notizia'),
 'compare-past':t('Compare now and before','Comparer maintenant et avant','Comparar el presente con el pasado','Comparar o presente com o passado','Jetzt und früher vergleichen','Confrontare adesso e prima'),
 'describe-person':t('Describe a person','Décrire une personne','Describir a una persona','Descrever uma pessoa','Eine Person beschreiben','Descrivere una persona'),
};

/** Authoring brief per topic (English). Not shown to learners. */
export const a2TopicIntent:Readonly<Record<A2Topic,string>>={
 'last-weekend':'Past tense: two short activities done last weekend (e.g. visited family, went to the park).',
 yesterday:'Past tense: what I did yesterday (e.g. worked a lot, cooked dinner).',
 'been-to':'Present perfect / experience: have you ever been to X? / I have never been to X.',
 'used-to':'Habitual past: as a child I used to play outside / live in the countryside.',
 'past-trip':'Past trip: last year I went to X; the trip was very nice.',
 'plans-tonight':'Ask: what are you doing tonight? / do you have plans for the weekend?',
 'going-to':'Near future: I am going to visit my parents / I am going to study tomorrow.',
 'suggest-plan':'Suggest: why don’t we go to the cinema? / how about going for a walk?',
 'change-plans':'Change: can we meet at six instead? / I have to cancel, sorry.',
 'confirm-plan':'Confirm: so, Saturday at seven? / perfect, see you on Saturday.',
 'rent-apartment':'Ask landlord: is the apartment still available? / how much is the rent per month?',
 'something-broken':'Report: the heating does not work / the shower is broken.',
 'bank-account':'At the bank: I would like to open an account / what documents do I need?',
 'post-office':'Post office: I would like to send this package to X / how long does it take?',
 haircut:'Hairdresser: just a little shorter, please / I would like a haircut.',
 appointment:'Phone/desk: I would like to make an appointment / is Tuesday morning possible?',
 'symptoms-since':'Since: I have had a cough for three days / I have had a fever since yesterday.',
 'medicine-instructions':'Ask pharmacist: how many times a day do I take it? / before or after meals?',
 'feel-better':'I feel better today / I am much better, thanks.',
 exercise:'I go running twice a week / I would like to exercise more.',
 'job-experience':'I worked for two years as a cook / I have experience in sales.',
 'enroll-course':'I would like to sign up for the language course / when does the course start?',
 'ask-deadline':'When do I have to hand it in? / is Friday OK?',
 'describe-job':'I help customers / I answer emails and phone calls.',
 'day-off':'Could I take Friday off? / I need a day off next week.',
 'lost-luggage':'My suitcase did not arrive / I can’t find my luggage.',
 'missed-train':'I missed my train / when is the next one?',
 'hotel-problem':'The air conditioning does not work / the room is very noisy, can I change rooms?',
 'lost-way':'I think I am lost / can you show me on the map?',
 refund:'I would like a refund / can I exchange this? It is too small.',
 prefer:'I prefer tea to coffee / I prefer to stay home.',
 'opinion-think':'I think it is a good idea / in my opinion it is too expensive.',
 agree:'I agree / you are right.',
 'disagree-politely':'I am not so sure / I see it differently.',
 recommend:'I recommend this restaurant / you should try the soup.',
 'what-happened':'What happened? / I fell and hurt my arm (or: there was an accident).',
 'then-after':'First I had breakfast, then I went to work / after that, I went home.',
 surprise:'Really? That is great news! / what a surprise!',
 'compare-past':'Before I lived in X, now I live in Y / it is easier now than before.',
 'describe-person':'She is tall and has brown hair / he is very friendly.',
};
