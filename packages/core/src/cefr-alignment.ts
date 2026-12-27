/** Alignment of the playable course to the CEFR Companion Volume (Council of Europe, 2020) illustrative scales.
 *
 * Design reference, NOT certification: VoiceFirst is built on the CEFR but no lesson or unit is an official CEFR
 * test, and nothing here proves a learner's level. The mapping is VoiceFirst's own editorial judgment.
 *
 * Only scale identifiers and short scale names are stored; descriptor text is NOT reproduced (the Companion Volume
 * is © Council of Europe 2020; showing official descriptor text would need permission beyond short excerpts).
 * Scale names and grouping follow the Companion Volume, © Council of Europe 2020.
 */
import {courseUnits,type CurriculumUnit} from './curriculum-map.js';

export type CefrActivityMode='reception'|'production'|'interaction'|'mediation'|'competence'|'plurilingual';
export const cefrScales={
 // Reception
 'overall-oral-comprehension':{mode:'reception',name:'Overall oral comprehension'},
 'understanding-conversation-between-other-people':{mode:'reception',name:'Understanding conversation between other people'},
 'listening-as-a-member-of-a-live-audience':{mode:'reception',name:'Listening as a member of a live audience'},
 'listening-to-announcements-and-instructions':{mode:'reception',name:'Listening to announcements and instructions'},
 'listening-to-audio-media-and-recordings':{mode:'reception',name:'Listening to audio media and recordings'},
 'reading-for-information-and-argument':{mode:'reception',name:'Reading for information and argument'},
 'reading-as-a-leisure-activity':{mode:'reception',name:'Reading as a leisure activity'},
 'identifying-cues-and-inferring':{mode:'reception',name:'Identifying cues and inferring'},
 // Production
 'sustained-monologue-describing-experience':{mode:'production',name:'Sustained monologue: describing experience'},
 'sustained-monologue-giving-information':{mode:'production',name:'Sustained monologue: giving information'},
 'sustained-monologue-putting-a-case':{mode:'production',name:'Sustained monologue: putting a case'},
 'addressing-audiences':{mode:'production',name:'Addressing audiences'},
 'reports-and-essays':{mode:'production',name:'Reports and essays'},
 // Interaction
 'understanding-an-interlocutor':{mode:'interaction',name:'Understanding an interlocutor'},
 'conversation':{mode:'interaction',name:'Conversation'},
 'informal-discussion':{mode:'interaction',name:'Informal discussion (with friends)'},
 'formal-discussion':{mode:'interaction',name:'Formal discussion (meetings)'},
 'goal-oriented-cooperation':{mode:'interaction',name:'Goal-oriented co-operation'},
 'obtaining-goods-and-services':{mode:'interaction',name:'Obtaining goods and services'},
 'information-exchange':{mode:'interaction',name:'Information exchange'},
 'using-telecommunications':{mode:'interaction',name:'Using telecommunications'},
 'correspondence':{mode:'interaction',name:'Correspondence'},
 'asking-for-clarification':{mode:'interaction',name:'Asking for clarification'},
 'turntaking':{mode:'interaction',name:'Turntaking'},
 'compensating':{mode:'production',name:'Compensating'},
 // Mediation
 'relaying-specific-information':{mode:'mediation',name:'Relaying specific information'},
 'processing-text':{mode:'mediation',name:'Processing text'},
 'analysis-and-criticism-of-creative-texts':{mode:'mediation',name:'Analysis and criticism of creative texts'},
 'expressing-a-personal-response-to-creative-texts':{mode:'mediation',name:'Expressing a personal response to creative texts'},
 'facilitating-collaborative-interaction':{mode:'mediation',name:'Facilitating collaborative interaction with peers'},
 'facilitating-pluricultural-space':{mode:'mediation',name:'Facilitating pluricultural space'},
 'facilitating-communication-in-delicate-situations':{mode:'mediation',name:'Facilitating communication in delicate situations and disagreements'},
 'explaining-data':{mode:'mediation',name:'Explaining data'},
 'adapting-language':{mode:'mediation',name:'Adapting language'},
 'breaking-down-complicated-information':{mode:'mediation',name:'Breaking down complicated information'},
 // Plurilingual and pluricultural
 'building-on-pluricultural-repertoire':{mode:'plurilingual',name:'Building on pluricultural repertoire'},
 'plurilingual-comprehension':{mode:'plurilingual',name:'Plurilingual comprehension'},
 // Communicative language competences
 'vocabulary-range':{mode:'competence',name:'Vocabulary range'},
 'phonological-control':{mode:'competence',name:'Overall phonological control'},
 'sociolinguistic-appropriateness':{mode:'competence',name:'Sociolinguistic appropriateness'},
 'flexibility':{mode:'competence',name:'Flexibility'},
 'thematic-development':{mode:'competence',name:'Thematic development'},
 'coherence-and-cohesion':{mode:'competence',name:'Coherence and cohesion'},
 'propositional-precision':{mode:'competence',name:'Propositional precision'},
 'fluency':{mode:'competence',name:'Fluency'},
} as const satisfies Record<string,{mode:CefrActivityMode;name:string}>;
export type CefrScaleId=keyof typeof cefrScales;

/** Every lesson has listen → repeat → recall → checkpoint, so every unit PRACTISES these (none is assessed:
 * pronunciation is never scored from transcription). */
export const scalesPractisedByEveryLesson:readonly CefrScaleId[]=['overall-oral-comprehension','phonological-control','vocabulary-range'];

/** Main CEFR scales each live unit targets, beyond the ones every lesson practises. Editorial judgment. */
export const unitCefrScales:Readonly<Record<string,readonly CefrScaleId[]>>={
 'a1-contact':['conversation','sociolinguistic-appropriateness'],
 'a1-communication':['asking-for-clarification','understanding-an-interlocutor','compensating'],
 'a1-about-me':['information-exchange','sustained-monologue-describing-experience'],
 'a1-time':['information-exchange','goal-oriented-cooperation'],
 'a1-food':['obtaining-goods-and-services'],
 'a1-shopping':['obtaining-goods-and-services','information-exchange'],
 'a1-getting-around':['information-exchange','listening-to-announcements-and-instructions'],
 'a1-daily-life':['conversation','sustained-monologue-describing-experience'],
 'a1-work':['goal-oriented-cooperation','sociolinguistic-appropriateness'],
 'a1-health':['obtaining-goods-and-services','information-exchange'],
 'a1-social':['conversation','sociolinguistic-appropriateness'],
 'a2-past':['sustained-monologue-describing-experience','conversation'],
 'a2-plans':['informal-discussion','goal-oriented-cooperation'],
 'a2-housing':['obtaining-goods-and-services','using-telecommunications'],
 'a2-health':['obtaining-goods-and-services','listening-to-announcements-and-instructions'],
 'a2-work-study':['information-exchange','sustained-monologue-giving-information'],
 'a2-travel':['obtaining-goods-and-services','compensating'],
 'a2-opinions':['informal-discussion'],
 'a2-stories':['sustained-monologue-describing-experience','coherence-and-cohesion'],
 'a2-mediation':['relaying-specific-information','adapting-language','listening-to-announcements-and-instructions'],
 'a2-bridges':['plurilingual-comprehension','building-on-pluricultural-repertoire','compensating'],
 'b1-narrating':['sustained-monologue-describing-experience','coherence-and-cohesion'],
 'b1-opinions':['informal-discussion','sustained-monologue-putting-a-case'],
 'b1-workplace':['goal-oriented-cooperation','facilitating-collaborative-interaction'],
 'b1-media-culture':['listening-to-audio-media-and-recordings','expressing-a-personal-response-to-creative-texts'],
 'b1-unexpected':['obtaining-goods-and-services','compensating','using-telecommunications'],
 'b1-goals':['sustained-monologue-describing-experience','conversation'],
 'b1-community':['informal-discussion','relaying-specific-information'],
 'b1-conversation':['conversation','turntaking','fluency'],
 'b1-clarifying':['asking-for-clarification','understanding-an-interlocutor','compensating'],
 'b1-phone-media':['using-telecommunications','listening-to-audio-media-and-recordings','listening-to-announcements-and-instructions','relaying-specific-information'],
 'b2-argument':['sustained-monologue-putting-a-case','propositional-precision'],
 'b2-instructions':['listening-to-announcements-and-instructions','breaking-down-complicated-information'],
 'b2-professional':['formal-discussion','correspondence','sociolinguistic-appropriateness'],
 'b2-abstract':['sustained-monologue-giving-information','thematic-development'],
 'b2-negotiation':['goal-oriented-cooperation','formal-discussion','facilitating-communication-in-delicate-situations'],
 'b2-critical-reading':['reading-for-information-and-argument','processing-text'],
 'b2-formal-messages':['correspondence','reports-and-essays'],
 'b2-debate':['formal-discussion','turntaking','sustained-monologue-putting-a-case'],
 'b2-group-talk':['understanding-conversation-between-other-people','facilitating-collaborative-interaction','turntaking','relaying-specific-information'],
 'c1-register':['sociolinguistic-appropriateness','flexibility'],
 'c1-implicit':['identifying-cues-and-inferring','understanding-an-interlocutor'],
 'c1-academic':['sustained-monologue-putting-a-case','reports-and-essays','coherence-and-cohesion'],
 'c1-presentations':['addressing-audiences','listening-as-a-member-of-a-live-audience'],
 'c1-text-analysis':['analysis-and-criticism-of-creative-texts','reading-for-information-and-argument'],
 'c1-intercultural':['facilitating-pluricultural-space','building-on-pluricultural-repertoire'],
 'c1-synthesis':['processing-text','explaining-data'],
 'c1-precision':['propositional-precision','vocabulary-range'],
 'c2-idiomatic':['vocabulary-range','sociolinguistic-appropriateness','understanding-conversation-between-other-people'],
 'c2-implications':['identifying-cues-and-inferring','facilitating-communication-in-delicate-situations'],
 'c2-specialized':['sustained-monologue-giving-information','adapting-language'],
 'c2-multi-source':['processing-text','plurilingual-comprehension'],
 'c2-rhetoric':['addressing-audiences','thematic-development'],
 'c2-literary':['analysis-and-criticism-of-creative-texts','reading-as-a-leisure-activity'],
 'c2-high-stakes':['formal-discussion','facilitating-communication-in-delicate-situations','propositional-precision'],
 'c2-flexibility':['flexibility','fluency'],
};

export interface CefrCoverageRow{scale:CefrScaleId;name:string;mode:CefrActivityMode;units:string[];levels:CurriculumUnit['level'][]}
/** Coverage matrix: which live units (and levels) target each scale. Scales with no unit are gaps. */
export function cefrCoverage(units:readonly CurriculumUnit[]=courseUnits):CefrCoverageRow[]{
 return (Object.keys(cefrScales) as CefrScaleId[]).map(scale=>{
  const hits=units.filter(unit=>(unitCefrScales[unit.id]??[]).includes(scale)||scalesPractisedByEveryLesson.includes(scale));
  return {scale,name:cefrScales[scale].name,mode:cefrScales[scale].mode,units:hits.map(u=>u.id),levels:[...new Set(hits.map(u=>u.level))]};
 });
}
