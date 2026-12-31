(function(root){
const shuffle=(a,r=Math.random)=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const check=(ok,msg='Ação inválida')=>{if(!ok)throw Error(msg)};
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,'').trim().replace(/\s+/g,' ');
const E={
 startImpostor(names,pool,opts={},r=Math.random){check(names.length>=3&&names.length<=20&&pool.length,'Turma ou baralho inválido');let count=opts.count??1;check(Number.isInteger(count)&&count>=1&&count<=Math.floor((names.length-1)/2),'Impostores precisam ser minoria');return {names:[...names],card:shuffle(pool,r)[0],impostors:shuffle(names.map((_,i)=>i),r).slice(0,count),starter:Math.floor(r()*names.length),phase:'pass',i:0,clueRound:1,rounds:opts.rounds??2,hint:!!opts.hint,finalGuess:opts.finalGuess!==false,votes:[],voters:names.map((_,i)=>i),candidates:names.map((_,i)=>i),runoff:false,accused:null,winner:null};},
 reveal(s){check(s.phase==='pass');s.phase='secret';return s.impostors.includes(s.i)?{impostor:true,category:s.hint?s.card.category:null}:{impostor:false,word:s.card.word}},
 hide(s){check(s.phase==='secret');s.i++;s.phase=s.i===s.names.length?'clues':'pass';},
 nextClue(s){check(s.phase==='clues');if(s.clueRound<s.rounds)s.clueRound++;else{s.phase='votePass';s.i=0;}},
 showVote(s){check(s.phase==='votePass');s.phase='vote';},
 vote(s,target){check(s.phase==='vote'&&s.candidates.includes(target)&&target!==s.voters[s.i]);s.votes.push(target);s.i++;if(s.i<s.voters.length){s.phase='votePass';return;}let totals=s.names.map((_,i)=>s.votes.filter(v=>v===i).length),max=Math.max(...totals),tied=s.candidates.filter(i=>totals[i]===max);if(tied.length>1&&!s.runoff){s.candidates=tied;s.voters=s.names.map((_,i)=>i).filter(i=>!tied.includes(i));if(s.voters.length){s.votes=[];s.i=0;s.runoff=true;s.phase='votePass';return;}}if(tied.length!==1){s.winner='impostors';s.phase='end';return;}s.accused=tied[0];if(!s.impostors.includes(s.accused)){s.winner='impostors';s.phase='end';}else if(s.finalGuess){s.phase='guess';}else{s.winner='citizens';s.phase='end';}},
 guess(s,text){check(s.phase==='guess'&&norm(text));s.winner=norm(text)===norm(s.card.word)?'impostors':'citizens';s.phase='end';},
 judgeGuess(s,correct){check(s.phase==='guess');s.winner=correct?'impostors':'citizens';s.phase='end';},
 startMimic(names,pool,opts={},r=Math.random){check(names.length>=4&&names.length<=30&&pool.length,'São necessárias 4 a 30 pessoas');let seconds=opts.seconds??60,rounds=opts.rounds??3;check(Number.isInteger(seconds)&&seconds>0&&Number.isInteger(rounds)&&rounds>0);let shuffled=shuffle(names,r);return {teams:[{name:'Equipe Sol',members:shuffled.filter((_,i)=>i%2===0)},{name:'Equipe Lua',members:shuffled.filter((_,i)=>i%2===1)}],deck:shuffle(pool,r),pos:0,rounds,seconds,mode:opts.mode??'classic',turn:0,scores:[0,0],phase:'ready',deadline:null,turnPoints:0,history:[],twists:shuffle(opts.twists??[],r)};},
 actor(s){let t=s.turn%2,round=Math.floor(s.turn/2);return s.teams[t].members[round%s.teams[t].members.length]},
 draw(s,now=Date.now()){check(s.phase==='ready'&&s.pos<s.deck.length);s.phase='play';s.deadline=now+s.seconds*1000;s.turnPoints=0;},
 current(s){check(s.phase==='play'&&s.pos<s.deck.length);return s.deck[s.pos]},
 resolve(s,correct,now=Date.now()){check(s.phase==='play'&&s.pos<s.deck.length);let card=s.deck[s.pos++],valid=!!correct&&now<s.deadline;let points=valid?(s.mode==='rush'?1:card.points):0;s.turnPoints+=points;s.scores[s.turn%2]+=points;s.history.push({word:card.word,points,team:s.turn%2});if(s.mode!=='rush'||now>=s.deadline||s.pos>=s.deck.length)s.phase='summary';},
 expire(s,now=Date.now()){check(s.phase==='play'&&now>=s.deadline);E.resolve(s,false,now)},
 nextMimic(s){check(s.phase==='summary');s.turn++;s.phase=s.turn>=s.rounds*2||s.pos>=s.deck.length?'end':'ready';}
};if(typeof module!=='undefined')module.exports=E;else root.PartyEngine=E;
})(globalThis);
