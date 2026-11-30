'use client';
import {useEffect,useState} from 'react';
import {ArrowRight,BookOpen} from 'lucide-react';
import {activityDays,growthOf,type CharacterGame} from '@/lib/character';
import {springStages,canJump,type JourneyProfile} from '@/lib/journey';
import {storiesOpen} from '@/lib/frog-lore';
import {FrogMark} from './frog-mark';
import {FrogNotes} from './frog-notes';
import {Sheet,SpringRoute} from './poljjak-journey';
/** How many of the notebook's stories this device has already been shown, for the ‘new story’ dot. */
const NOTES_SEEN_KEY='poljjak-notes-seen';
/**
 * 개구리 수첩 and 나의 봄 여정 on the 기록 tab (0.60.0). Both look back at how far the friend and the person have come,
 * so they left the home, where the interview found too many things to press.
 * A dot says a story opened since the notebook was last read, or that the next size of mission can now be chosen.
 */
export function JournalLinks({game,profile,demo,onProfile,onNotice,onStartCheck,onNotes}:{game:CharacterGame;profile:JourneyProfile|null;demo:boolean;onProfile:(p:JourneyProfile)=>void;onNotice:(text:string)=>void;onStartCheck:()=>void;onNotes?:(open:boolean)=>void}){
 const [sheet,setSheet]=useState<'notes'|'journey'|null>(null);const [seen,setSeen]=useState(Infinity);
 useEffect(()=>{try{setSeen(Number(localStorage.getItem(NOTES_SEEN_KEY))||0);}catch{}},[]);
 useEffect(()=>()=>onNotes?.(false),[]);// eslint-disable-line react-hooks/exhaustive-deps
 const growth=growthOf(game);const days=activityDays(game);const stories=storiesOpen(growth.id).length;const newStory=!demo&&stories>seen;const ready=!!profile&&canJump(profile);
 const openNotes=()=>{onNotes?.(true);setSheet('notes');setSeen(stories);if(!demo){try{localStorage.setItem(NOTES_SEEN_KEY,String(stories));}catch{}}};
 const close=()=>{if(sheet==='notes')onNotes?.(false);setSheet(null);};
 if(!game.character&&!profile)return null;
 return <div className="journal-links">
  {game.character&&<button className="home-entry" onClick={openNotes} aria-label={`개구리 수첩 열기. ${growth.name}, 함께한 날 ${days}일${newStory?'. 새 이야기가 있어요':''}`}><span className="home-entry-icon"><BookOpen size={18}/></span><span className="home-entry-copy"><span className="step-label">개구리 수첩</span><strong>{growth.name} · 함께한 날 {days}일{newStory&&<i className="gift-dot" aria-hidden="true"/>}</strong></span><ArrowRight size={17}/></button>}
  {profile&&<button className="home-entry" onClick={()=>setSheet('journey')} aria-label={`나의 봄 여정 열기. 지금은 ${springStages[profile.stage].title}${ready?'. 다음 크기로 갈지 고를 수 있어요':''}`}><span className="home-entry-icon"><FrogMark size={20} color={game.character?.color}/></span><span className="home-entry-copy"><span className="step-label">나의 봄 여정</span><strong>지금은 {springStages[profile.stage].title}{ready&&<i className="gift-dot" aria-hidden="true"/>}</strong></span><ArrowRight size={17}/></button>}
  {sheet==='notes'&&game.character&&<Sheet label="개구리 수첩" onClose={close}><FrogNotes game={game}/></Sheet>}
  {sheet==='journey'&&profile&&<Sheet label="나의 봄 여정" onClose={close}><SpringRoute profile={profile} color={game.character?.color} onProfile={onProfile} onNotice={onNotice} onStartCheck={onStartCheck} onClose={close}/></Sheet>}
 </div>;
}
