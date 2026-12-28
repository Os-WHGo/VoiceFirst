/** Bridge units (VoiceFirst map v1.1, 2026-12-27): five units that close the gaps the CEFR Companion Volume coverage
 * matrix showed (cefr-alignment.ts): early mediation, plurilingual strategies, clarification beyond A1, telephone and
 * recorded media, and following group conversations. Original text written for VoiceFirst. CEFR is a design reference
 * only: NOT an accredited or certified curriculum. Phrases per language live in bridge/<language>.ts.
 */
import type {LocalizedText} from './course.js';

const t=(en:string,fr:string,es:string,pt:string,de:string,it:string):LocalizedText=>({'en-CA':en,'fr-CA':fr,es,'pt-BR':pt,de,it});

export const bridgeTopicKeys=[
 // A2 · helping someone understand (mediation)
 'relay-message','explain-sign','tell-what-said','help-visitor','say-it-simply',
 // A2 · using the languages you know (plurilingual)
 'similar-word','guess-from-similar','false-friend','languages-i-speak','language-helps',
 // B1 · checking understanding
 'confirm-i-understood','did-you-mean','say-another-way','summarize-back','ask-example',
 // B1 · phone calls and recordings
 'leave-voicemail','bad-line','call-back','heard-podcast','announcement-change',
 // B2 · following group conversations
 'join-conversation','what-missed','catch-up-summary','invite-to-speak','back-to-topic',
] as const;
export type BridgeTopic=(typeof bridgeTopicKeys)[number];

export const bridgeTopicLevel:Readonly<Record<BridgeTopic,'A2'|'B1'|'B2'>>=Object.fromEntries(bridgeTopicKeys.map((topic,i)=>
 [topic,i<10?'A2':i<20?'B1':'B2'])) as Record<BridgeTopic,'A2'|'B1'|'B2'>;

export const bridgeTopicGoals:Readonly<Record<BridgeTopic,LocalizedText>>={
 'relay-message':t('Pass on a short message','Transmettre un court message','Pasar un mensaje corto','Passar um recado curto','Eine kurze Nachricht weitergeben','Riferire un breve messaggio'),
 'explain-sign':t('Explain what a sign or notice says','Expliquer ce que dit une affiche','Explicar lo que dice un cartel o aviso','Explicar o que diz uma placa ou aviso','Erklären, was auf einem Schild steht','Spiegare cosa dice un cartello'),
 'tell-what-said':t('Tell someone what another person said','Dire à quelqu’un ce qu’une autre personne a dit','Contarle a alguien lo que dijo otra persona','Contar a alguém o que outra pessoa disse','Jemandem sagen, was eine andere Person gesagt hat','Dire a qualcuno cosa ha detto un’altra persona'),
 'help-visitor':t('Help a visitor with simple information','Aider un visiteur avec une information simple','Ayudar a un visitante con información sencilla','Ajudar um visitante com uma informação simples','Einem Besucher mit einer einfachen Auskunft helfen','Aiutare un visitatore con un’informazione semplice'),
 'say-it-simply':t('Say something in simpler words','Dire quelque chose plus simplement','Decir algo con palabras más sencillas','Dizer algo com palavras mais simples','Etwas mit einfacheren Worten sagen','Dire qualcosa con parole più semplici'),
 'similar-word':t('Ask if a word is like one in your language','Demander si un mot ressemble à un mot de ta langue','Preguntar si una palabra se parece a una de tu idioma','Perguntar se uma palavra parece com uma da sua língua','Fragen, ob ein Wort einem Wort deiner Sprache ähnelt','Chiedere se una parola somiglia a una della tua lingua'),
 'guess-from-similar':t('Say you understand thanks to a similar word','Dire que tu comprends grâce à un mot semblable','Decir que entiendes gracias a una palabra parecida','Dizer que você entende por causa de uma palavra parecida','Sagen, dass man etwas dank eines ähnlichen Wortes versteht','Dire che capisci grazie a una parola simile'),
 'false-friend':t('Check that a word does not mean what you think','Vérifier qu’un mot ne veut pas dire ce que tu penses','Comprobar que una palabra no significa lo que crees','Conferir se uma palavra não significa o que você pensa','Prüfen, ob ein Wort nicht etwas anderes bedeutet','Verificare che una parola non significhi quello che pensi'),
 'languages-i-speak':t('Say which languages you speak and how well','Dire quelles langues tu parles et à quel point','Decir qué idiomas hablas y qué tan bien','Dizer quais línguas você fala e quão bem','Sagen, welche Sprachen man wie gut spricht','Dire quali lingue parli e quanto bene'),
 'language-helps':t('Say how another language helps you learn','Dire comment une autre langue t’aide à apprendre','Decir cómo te ayuda otro idioma a aprender','Dizer como outra língua ajuda você a aprender','Sagen, wie eine andere Sprache beim Lernen hilft','Dire come un’altra lingua ti aiuta a imparare'),
 'confirm-i-understood':t('Check that you understood correctly','Vérifier que tu as bien compris','Comprobar que entendiste bien','Conferir se você entendeu direito','Prüfen, ob man richtig verstanden hat','Verificare di aver capito bene'),
 'did-you-mean':t('Ask whether someone meant something','Demander si quelqu’un voulait dire quelque chose','Preguntar si alguien quería decir algo','Perguntar se alguém quis dizer algo','Fragen, ob jemand etwas Bestimmtes gemeint hat','Chiedere se qualcuno intendeva qualcosa'),
 'say-another-way':t('Ask someone to say it another way','Demander de le dire autrement','Pedir que lo digan de otra manera','Pedir para dizer de outro jeito','Bitten, es anders auszudrücken','Chiedere di dirlo in un altro modo'),
 'summarize-back':t('Repeat back what you understood','Reformuler ce que tu as compris','Repetir con tus palabras lo que entendiste','Repetir com suas palavras o que você entendeu','Mit eigenen Worten wiederholen, was man verstanden hat','Ripetere con parole tue quello che hai capito'),
 'ask-example':t('Ask for an example','Demander un exemple','Pedir un ejemplo','Pedir um exemplo','Um ein Beispiel bitten','Chiedere un esempio'),
 'leave-voicemail':t('Leave a voicemail','Laisser un message vocal','Dejar un mensaje de voz','Deixar uma mensagem de voz','Eine Nachricht auf der Mailbox hinterlassen','Lasciare un messaggio in segreteria'),
 'bad-line':t('Deal with a bad phone line','Gérer une mauvaise ligne','Resolver una llamada que se oye mal','Lidar com uma ligação ruim','Mit einer schlechten Verbindung umgehen','Gestire una linea disturbata'),
 'call-back':t('Ask someone to call you back','Demander qu’on te rappelle','Pedir que te devuelvan la llamada','Pedir para retornarem a ligação','Um einen Rückruf bitten','Chiedere di essere richiamato'),
 'heard-podcast':t('Say what you heard in a podcast or on the radio','Dire ce que tu as entendu dans un balado ou à la radio','Contar lo que escuchaste en un pódcast o en la radio','Contar o que você ouviu num podcast ou no rádio','Erzählen, was man in einem Podcast oder im Radio gehört hat','Raccontare cosa hai sentito in un podcast o alla radio'),
 'announcement-change':t('Pass on a change you heard in an announcement','Transmettre un changement entendu dans une annonce','Avisar de un cambio que escuchaste en un anuncio','Avisar sobre uma mudança ouvida num aviso','Eine Änderung aus einer Durchsage weitergeben','Riferire un cambiamento sentito in un annuncio'),
 'join-conversation':t('Join a conversation that has already started','Te joindre à une conversation déjà commencée','Unirte a una conversación que ya empezó','Entrar numa conversa que já começou','Sich an einem laufenden Gespräch beteiligen','Inserirti in una conversazione già iniziata'),
 'what-missed':t('Ask what you missed','Demander ce que tu as manqué','Preguntar qué te perdiste','Perguntar o que você perdeu','Fragen, was man verpasst hat','Chiedere cosa ti sei perso'),
 'catch-up-summary':t('Sum up the discussion for someone who just arrived','Résumer la discussion pour quelqu’un qui arrive','Resumir la conversación a alguien que acaba de llegar','Resumir a conversa para quem acabou de chegar','Das Gespräch für jemanden zusammenfassen, der gerade kommt','Riassumere la discussione per chi è appena arrivato'),
 'invite-to-speak':t('Invite a quieter person to give their view','Inviter une personne plus discrète à donner son avis','Invitar a alguien más callado a dar su opinión','Convidar alguém mais calado a dar sua opinião','Eine ruhigere Person einladen, ihre Meinung zu sagen','Invitare una persona più silenziosa a dire la sua'),
 'back-to-topic':t('Bring the group back to the topic','Ramener le groupe au sujet','Volver a centrar al grupo en el tema','Trazer o grupo de volta ao assunto','Die Gruppe zum Thema zurückführen','Riportare il gruppo all’argomento'),
};

/** Authoring brief per topic (English). Not shown to learners. Mediation here happens INSIDE the target language
 * (the learner relays or simplifies content for a third person), so lessons stay monolingual and voice-first. */
export const bridgeTopicIntent:Readonly<Record<BridgeTopic,string>>={
 'relay-message':'A2 relay: Ana called; she says she will be late / your brother says the dinner is at seven.',
 'explain-sign':'A2: the sign says the shop is closed on Sundays / it says you cannot park here.',
 'tell-what-said':'A2 reported speech, simple: the doctor said I need to rest / she said the train leaves at nine.',
 'help-visitor':'A2: the bus stop is just over there / the museum opens at ten, you can buy tickets inside.',
 'say-it-simply':'A2: in other words, it is free / that means you have to wait a little.',
 'similar-word':'A2: is this word like the English word? / in my language we say almost the same thing.',
 'guess-from-similar':'A2: I understand because it is similar in my language / I can guess the meaning from the word.',
 'false-friend':'A2: does this word really mean that? / careful, it does not mean the same thing in my language.',
 'languages-i-speak':'A2: I speak Spanish and a little English / I understand French better than I speak it.',
 'language-helps':'A2: knowing Italian helps me understand Spanish / many words are similar, so it is easier.',
 'confirm-i-understood':'B1: so, if I understood correctly, we meet tomorrow? / let me check that I got it right.',
 'did-you-mean':'B1: do you mean the meeting is cancelled? / when you say soon, do you mean this week?',
 'say-another-way':'B1: could you explain that in another way? / sorry, could you put it more simply?',
 'summarize-back':'B1: so basically you need the report by Friday / if I understand, the problem is the price.',
 'ask-example':'B1: could you give me an example? / what would that look like in practice?',
 'leave-voicemail':'B1 voicemail: hi, it is Sam, please call me back when you can / I am calling about the appointment.',
 'bad-line':'B1: sorry, the line is bad, I can barely hear you / you are breaking up, can you repeat that?',
 'call-back':'B1: could you call me back in ten minutes? / I will call you back after the meeting.',
 'heard-podcast':'B1: I heard an interesting podcast about sleep / on the radio they said it will rain all week.',
 'announcement-change':'B1: they just announced the train leaves from another platform / the flight is delayed by an hour.',
 'join-conversation':'B2: sorry to jump in, but I couldn’t help hearing you mention X / mind if I join you?',
 'what-missed':'B2: what did I miss? / sorry I am late, where are you up to?',
 'catch-up-summary':'B2: in short, we agreed to move the deadline / so far we have been discussing the budget.',
 'invite-to-speak':'B2 facilitating: we have not heard from you yet, what do you think? / I would like to hear your view on this.',
 'back-to-topic':'B2: let us get back to the main point / that is interesting, but maybe we should focus on X.',
};
