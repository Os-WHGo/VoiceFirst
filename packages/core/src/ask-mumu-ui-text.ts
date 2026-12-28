/** Interface text of «Pregúntale a MUMU», the optional local AI tutor, in the six interface languages.
 * {size} is a formatted size (e.g. "491 MB"); {pct} a whole percentage. */
import type {TargetLanguage} from './types.js';
export interface AskMumuUiText {
 title:string;rowSub:string;sub:string;notice:string;privacy:string;untested:string;wifi:string;
 modelLabel:string;recommended:string;lighter:string;needsMemory:string;download:string;downloading:string;verifying:string;cancel:string;
 failedNetwork:string;failedSpace:string;failedVerify:string;unsupported:string;lowMemory:string;installed:string;del:string;
 lessonLabel:string;prev:string;next:string;capExplain:string;capRephrase:string;capRoleplay:string;
 placeholder:string;ask:string;loading:string;thinking:string;answerLabel:string;blocked:string;textOnly:string;healthRedirect:string;
}
const es:AskMumuUiText={
 title:'Pregúntale a MUMU',rowSub:'IA local experimental · funciona sin internet',
 sub:'Dudas sobre una lección, con una IA pequeña que funciona dentro de tu teléfono.',
 notice:'Experimental. Las respuestas las genera una IA pequeña dentro de tu teléfono y pueden tener errores. No evalúa tu pronunciación ni pone notas, y no reemplaza las lecciones.',
 privacy:'Primero hay que descargar el modelo una vez ({size}) desde Hugging Face, del repositorio oficial de Qwen (licencia Apache 2.0). Esa descarga es la única conexión: tus preguntas, tu voz y tus datos no salen del teléfono.',
 untested:'Aún no se ha medido en teléfonos reales: puede tardar, calentar el teléfono o cerrarse si falta memoria.',
 wifi:'Usa Wi-Fi: son {size}.',modelLabel:'Modelo',recommended:'Recomendado · mejor calidad',lighter:'Más ligero, menos preciso',needsMemory:'Necesita unos {ram} de memoria libre en el teléfono.',
 download:'Descargar modelo ({size})',downloading:'Descargando… {pct} %',verifying:'Comprobando el archivo…',cancel:'Cancelar',
 failedNetwork:'No se pudo descargar. Revisa la conexión e inténtalo de nuevo.',failedSpace:'No hay espacio suficiente en el teléfono.',
 failedVerify:'El archivo descargado no coincide con el esperado y se borró.',unsupported:'Solo está disponible en la app de Android o iPhone, no en la web.',
 lowMemory:'Ahora el teléfono no tiene memoria libre suficiente. Cierra otras apps e inténtalo de nuevo.',
 installed:'Modelo instalado y verificado ({size}).',del:'Borrar el modelo del teléfono',
 lessonLabel:'Lección',prev:'Anterior',next:'Siguiente',capExplain:'Explícame una frase',capRephrase:'Mejora mi respuesta',capRoleplay:'Practiquemos un diálogo',
 placeholder:'Escribe tu pregunta o tu frase',ask:'Preguntar',loading:'Cargando el modelo…',thinking:'MUMU está pensando…',
 answerLabel:'Respuesta de IA local · puede equivocarse',blocked:'MUMU no pudo responder. Prueba con una pregunta más corta.',
 textOnly:'Por ahora se pregunta por escrito; la voz llegará después.',
 healthRedirect:'MUMU no puede opinar sobre temas de salud, aprendizaje o diagnósticos. Si algo te preocupa, habla con un profesional. Si quieres, seguimos con la lección.',
};
const en:AskMumuUiText={
 title:'Ask MUMU',rowSub:'Experimental local AI · works offline',
 sub:'Questions about a lesson, answered by a small AI that runs inside your phone.',
 notice:'Experimental. Answers come from a small AI inside your phone and can contain mistakes. It does not assess your pronunciation or give scores, and it does not replace the lessons.',
 privacy:'First the model must be downloaded once ({size}) from Hugging Face, from the official Qwen repository (Apache 2.0 license). That download is the only connection: your questions, your voice and your data never leave the phone.',
 untested:'Not yet measured on real phones: it may be slow, warm up the phone or close if memory runs out.',
 wifi:'Use Wi-Fi: it is {size}.',modelLabel:'Model',recommended:'Recommended · best quality',lighter:'Lighter, less accurate',needsMemory:'Needs about {ram} of free memory on the phone.',
 download:'Download model ({size})',downloading:'Downloading… {pct}%',verifying:'Checking the file…',cancel:'Cancel',
 failedNetwork:'The download failed. Check your connection and try again.',failedSpace:'There is not enough space on the phone.',
 failedVerify:'The downloaded file did not match the expected one and was deleted.',unsupported:'Only available in the Android or iPhone app, not on the web.',
 lowMemory:'The phone does not have enough free memory right now. Close other apps and try again.',
 installed:'Model installed and verified ({size}).',del:'Delete the model from the phone',
 lessonLabel:'Lesson',prev:'Previous',next:'Next',capExplain:'Explain a phrase',capRephrase:'Improve my answer',capRoleplay:'Let’s practise a dialogue',
 placeholder:'Type your question or your sentence',ask:'Ask',loading:'Loading the model…',thinking:'MUMU is thinking…',
 answerLabel:'Local AI answer · may be wrong',blocked:'MUMU could not answer. Try a shorter question.',
 textOnly:'For now you ask in writing; voice will come later.',
 healthRedirect:'MUMU cannot comment on health, learning differences or diagnoses. If something worries you, talk to a professional. We can keep going with the lesson whenever you like.',
};
const fr:AskMumuUiText={
 title:'Demande à MUMU',rowSub:'IA locale expérimentale · fonctionne sans Internet',
 sub:'Des questions sur une leçon, avec une petite IA qui fonctionne dans ton téléphone.',
 notice:'Expérimental. Les réponses viennent d’une petite IA dans ton téléphone et peuvent contenir des erreurs. Elle n’évalue pas ta prononciation, ne donne pas de notes et ne remplace pas les leçons.',
 privacy:'Il faut d’abord télécharger le modèle une fois ({size}) depuis Hugging Face, dans le dépôt officiel de Qwen (licence Apache 2.0). Ce téléchargement est la seule connexion : tes questions, ta voix et tes données ne quittent pas le téléphone.',
 untested:'Pas encore mesuré sur de vrais téléphones : il peut être lent, chauffer le téléphone ou se fermer si la mémoire manque.',
 wifi:'Utilise le Wi-Fi : {size}.',modelLabel:'Modèle',recommended:'Recommandé · meilleure qualité',lighter:'Plus léger, moins précis',needsMemory:'Il faut environ {ram} de mémoire libre sur le téléphone.',
 download:'Télécharger le modèle ({size})',downloading:'Téléchargement… {pct} %',verifying:'Vérification du fichier…',cancel:'Annuler',
 failedNetwork:'Le téléchargement a échoué. Vérifie la connexion et réessaie.',failedSpace:'Il n’y a pas assez d’espace sur le téléphone.',
 failedVerify:'Le fichier téléchargé ne correspond pas à celui attendu et a été supprimé.',unsupported:'Disponible seulement dans l’app Android ou iPhone, pas sur le Web.',
 lowMemory:'Le téléphone n’a pas assez de mémoire libre pour l’instant. Ferme d’autres apps et réessaie.',
 installed:'Modèle installé et vérifié ({size}).',del:'Supprimer le modèle du téléphone',
 lessonLabel:'Leçon',prev:'Précédente',next:'Suivante',capExplain:'Explique-moi une phrase',capRephrase:'Améliore ma réponse',capRoleplay:'Pratiquons un dialogue',
 placeholder:'Écris ta question ou ta phrase',ask:'Demander',loading:'Chargement du modèle…',thinking:'MUMU réfléchit…',
 answerLabel:'Réponse d’IA locale · peut se tromper',blocked:'MUMU n’a pas pu répondre. Essaie une question plus courte.',
 textOnly:'Pour l’instant, on pose les questions par écrit ; la voix viendra plus tard.',
 healthRedirect:'MUMU ne peut pas donner d’avis sur la santé, les difficultés d’apprentissage ou les diagnostics. Si quelque chose t’inquiète, parles-en à un professionnel. On peut continuer la leçon quand tu veux.',
};
const pt:AskMumuUiText={
 title:'Pergunte ao MUMU',rowSub:'IA local experimental · funciona sem internet',
 sub:'Dúvidas sobre uma lição, com uma IA pequena que funciona dentro do seu celular.',
 notice:'Experimental. As respostas vêm de uma IA pequena dentro do seu celular e podem ter erros. Ela não avalia sua pronúncia nem dá notas, e não substitui as lições.',
 privacy:'Primeiro é preciso baixar o modelo uma vez ({size}) do Hugging Face, do repositório oficial da Qwen (licença Apache 2.0). Esse download é a única conexão: suas perguntas, sua voz e seus dados não saem do celular.',
 untested:'Ainda não foi medido em celulares reais: pode demorar, esquentar o celular ou fechar se faltar memória.',
 wifi:'Use Wi-Fi: são {size}.',modelLabel:'Modelo',recommended:'Recomendado · melhor qualidade',lighter:'Mais leve, menos preciso',needsMemory:'Precisa de cerca de {ram} de memória livre no celular.',
 download:'Baixar modelo ({size})',downloading:'Baixando… {pct}%',verifying:'Verificando o arquivo…',cancel:'Cancelar',
 failedNetwork:'Não foi possível baixar. Verifique a conexão e tente de novo.',failedSpace:'Não há espaço suficiente no celular.',
 failedVerify:'O arquivo baixado não corresponde ao esperado e foi apagado.',unsupported:'Disponível só no app de Android ou iPhone, não na web.',
 lowMemory:'Agora o celular não tem memória livre suficiente. Feche outros apps e tente de novo.',
 installed:'Modelo instalado e verificado ({size}).',del:'Apagar o modelo do celular',
 lessonLabel:'Lição',prev:'Anterior',next:'Próxima',capExplain:'Explique uma frase',capRephrase:'Melhore minha resposta',capRoleplay:'Vamos praticar um diálogo',
 placeholder:'Escreva sua pergunta ou sua frase',ask:'Perguntar',loading:'Carregando o modelo…',thinking:'O MUMU está pensando…',
 answerLabel:'Resposta de IA local · pode errar',blocked:'O MUMU não conseguiu responder. Tente uma pergunta mais curta.',
 textOnly:'Por enquanto as perguntas são escritas; a voz virá depois.',
 healthRedirect:'O MUMU não pode opinar sobre saúde, dificuldades de aprendizagem ou diagnósticos. Se algo preocupa você, fale com um profissional. Podemos continuar a lição quando quiser.',
};
const de:AskMumuUiText={
 title:'Frag MUMU',rowSub:'Experimentelle lokale KI · funktioniert offline',
 sub:'Fragen zu einer Lektion, beantwortet von einer kleinen KI direkt auf deinem Handy.',
 notice:'Experimentell. Die Antworten stammen von einer kleinen KI auf deinem Handy und können Fehler enthalten. Sie bewertet deine Aussprache nicht, vergibt keine Noten und ersetzt die Lektionen nicht.',
 privacy:'Zuerst muss das Modell einmal heruntergeladen werden ({size}), von Hugging Face aus dem offiziellen Qwen-Repository (Lizenz Apache 2.0). Dieser Download ist die einzige Verbindung: Deine Fragen, deine Stimme und deine Daten verlassen das Handy nicht.',
 untested:'Noch nicht auf echten Handys gemessen: Es kann langsam sein, das Handy erwärmen oder sich schließen, wenn der Speicher nicht reicht.',
 wifi:'Nutze WLAN: {size}.',modelLabel:'Modell',recommended:'Empfohlen · beste Qualität',lighter:'Leichter, weniger genau',needsMemory:'Braucht etwa {ram} freien Arbeitsspeicher auf dem Handy.',
 download:'Modell herunterladen ({size})',downloading:'Wird heruntergeladen … {pct} %',verifying:'Datei wird geprüft …',cancel:'Abbrechen',
 failedNetwork:'Der Download ist fehlgeschlagen. Prüfe die Verbindung und versuche es erneut.',failedSpace:'Auf dem Handy ist nicht genug Platz.',
 failedVerify:'Die heruntergeladene Datei entspricht nicht der erwarteten und wurde gelöscht.',unsupported:'Nur in der Android- oder iPhone-App verfügbar, nicht im Web.',
 lowMemory:'Das Handy hat gerade nicht genug freien Speicher. Schließe andere Apps und versuche es erneut.',
 installed:'Modell installiert und geprüft ({size}).',del:'Modell vom Handy löschen',
 lessonLabel:'Lektion',prev:'Zurück',next:'Weiter',capExplain:'Erklär mir einen Satz',capRephrase:'Verbessere meine Antwort',capRoleplay:'Lass uns einen Dialog üben',
 placeholder:'Schreib deine Frage oder deinen Satz',ask:'Fragen',loading:'Modell wird geladen …',thinking:'MUMU denkt nach …',
 answerLabel:'Antwort einer lokalen KI · kann sich irren',blocked:'MUMU konnte nicht antworten. Versuch es mit einer kürzeren Frage.',
 textOnly:'Vorerst fragst du schriftlich; die Sprachfunktion kommt später.',
 healthRedirect:'MUMU kann nichts zu Gesundheit, Lernschwierigkeiten oder Diagnosen sagen. Wenn dich etwas beschäftigt, sprich mit einer Fachperson. Wir können jederzeit mit der Lektion weitermachen.',
};
const it:AskMumuUiText={
 title:'Chiedi a MUMU',rowSub:'IA locale sperimentale · funziona senza internet',
 sub:'Dubbi su una lezione, con una piccola IA che funziona dentro il tuo telefono.',
 notice:'Sperimentale. Le risposte vengono da una piccola IA dentro il tuo telefono e possono contenere errori. Non valuta la tua pronuncia, non dà voti e non sostituisce le lezioni.',
 privacy:'Prima bisogna scaricare il modello una volta ({size}) da Hugging Face, dal repository ufficiale di Qwen (licenza Apache 2.0). Quel download è l’unica connessione: le tue domande, la tua voce e i tuoi dati non escono dal telefono.',
 untested:'Non ancora misurato su telefoni reali: può essere lento, scaldare il telefono o chiudersi se manca memoria.',
 wifi:'Usa il Wi-Fi: sono {size}.',modelLabel:'Modello',recommended:'Consigliato · qualità migliore',lighter:'Più leggero, meno preciso',needsMemory:'Servono circa {ram} di memoria libera sul telefono.',
 download:'Scarica il modello ({size})',downloading:'Download… {pct} %',verifying:'Controllo del file…',cancel:'Annulla',
 failedNetwork:'Download non riuscito. Controlla la connessione e riprova.',failedSpace:'Non c’è abbastanza spazio sul telefono.',
 failedVerify:'Il file scaricato non corrisponde a quello previsto ed è stato eliminato.',unsupported:'Disponibile solo nell’app Android o iPhone, non sul web.',
 lowMemory:'Ora il telefono non ha abbastanza memoria libera. Chiudi altre app e riprova.',
 installed:'Modello installato e verificato ({size}).',del:'Elimina il modello dal telefono',
 lessonLabel:'Lezione',prev:'Precedente',next:'Successiva',capExplain:'Spiegami una frase',capRephrase:'Migliora la mia risposta',capRoleplay:'Facciamo pratica con un dialogo',
 placeholder:'Scrivi la tua domanda o la tua frase',ask:'Chiedi',loading:'Caricamento del modello…',thinking:'MUMU sta pensando…',
 answerLabel:'Risposta di IA locale · può sbagliare',blocked:'MUMU non è riuscito a rispondere. Prova con una domanda più breve.',
 textOnly:'Per ora si chiede per iscritto; la voce arriverà più avanti.',
 healthRedirect:'MUMU non può esprimersi su salute, difficoltà di apprendimento o diagnosi. Se qualcosa ti preoccupa, parlane con un professionista. Possiamo continuare la lezione quando vuoi.',
};
const texts:Readonly<Record<TargetLanguage,AskMumuUiText>>={es,'en-CA':en,'fr-CA':fr,'pt-BR':pt,de,it};
export function askMumuUi(language:TargetLanguage):AskMumuUiText{return texts[language]??es;}
/** "491 MB" / "1.1 GB" with the interface's decimal separator. */
export function formatModelSize(bytes:number,language:TargetLanguage):string{
 const comma=language!=='en-CA';
 if(bytes>=1e9){const v=(bytes/1e9).toFixed(1);return (comma?v.replace('.',','):v)+' GB';}
 return Math.round(bytes/1e6)+' MB';
}
