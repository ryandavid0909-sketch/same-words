"use strict";
/* ---------- comparing two versions of a sentence ---------- */
const words=s=>s.trim().split(/\s+/).filter(Boolean);
function diff(a,b){
  const A=words(a),B=words(b),n=A.length,m=B.length;
  if(!n&&!m)return[];
  if(!n)return[{k:"ins",t:B.join(" ")}];
  if(!m)return[{k:"del",t:A.join(" ")}];
  const L=Array.from({length:n+1},()=>new Array(m+1).fill(0));
  for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=A[i]===B[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
  if(L[0][0]<n&&L[0][0]/Math.max(n,m)<.4)return[{k:"del",t:A.join(" ")},{k:"ins",t:B.join(" ")}];
  const ops=[];let i=0,j=0;
  while(i<n||j<m){
    if(i<n&&j<m&&A[i]===B[j])ops.push({k:"same",a:A[i++],b:B[j++]});
    else if(i<n&&(j>=m||L[i+1][j]>=L[i][j+1]))ops.push({k:"del",a:A[i++]});
    else ops.push({k:"ins",b:B[j++]});
  }
  // One unchanged word between two changes reads better as part of the change.
  for(let x=1;x<ops.length-1;x++)if(ops[x].k==="same"&&ops[x-1].k!=="same"&&ops[x+1].k!=="same")ops[x].k="both";
  const out=[];let d=[],s=[];
  const flush=()=>{if(d.length)out.push({k:"del",t:d.join(" ")});if(s.length)out.push({k:"ins",t:s.join(" ")});d=[];s=[];};
  let run=[];const flushRun=()=>{if(run.length)out.push({k:"same",t:run.join(" ")});run=[];};
  for(const o of ops){
    if(o.k==="same"){flush();run.push(o.b);}
    else{flushRun();if(o.k!=="ins")d.push(o.a);if(o.k!=="del")s.push(o.b);}
  }
  flush();flushRun();return out;
}
const changed=(a,b)=>diff(a,b).some(p=>p.k!=="same");

/* ---------- state: kept in this tab only ---------- */
const KEY="same-words-2";
let persisted=true;
const freshCase=()=>({writer:null,claim0:"",reason0:"",claim:"",reason:"",steps:[],depends:""});
const freshState=()=>({stage:"start",letter:freshCase(),pullman:freshCase(),card:null,draft:null,phase:"choose",note:"",fields:{},back:[]});
const STAGES=["start","reason","ask","weigh","depends","record","p-pick","p-reason","p-break","p-weigh","p-record"];
let S=load()||freshState();
function load(){try{const x=JSON.parse(sessionStorage.getItem(KEY));return x&&STAGES.includes(x.stage)&&x.letter&&x.pullman&&x.fields&&Array.isArray(x.back)?x:null;}catch{return null;}}
function save(){try{sessionStorage.setItem(KEY,JSON.stringify(S));persisted=true;}catch{persisted=false;}}
const inP=()=>S.stage.startsWith("p-");
const C=()=>inP()?S.pullman:S.letter;
function mark(){const{back,...now}=S;S.back.push(JSON.stringify(now));if(S.back.length>30)S.back.shift();}
function goBack(){const prev=S.back.pop();if(!prev)return;const back=S.back;S=JSON.parse(prev);S.back=back;show();}
/* go(): change stage. commit=true closes the door behind it, so first words can't be rewritten after seeing evidence. */
function go(stage,extra={},commit=false){if(commit)S.back=[];else mark();Object.assign(S,{phase:"choose",note:"",draft:null},extra,{stage});show();}

/* ---------- small helpers ---------- */
const app=document.getElementById("app"),live=document.getElementById("live");
function el(tag,props={},...kids){const n=document.createElement(tag);for(const k in props){const v=props[k];if(v==null)continue;if(k==="on")n.addEventListener("click",v);else if(k in n)n[k]=v;else n.setAttribute(k,v);}n.append(...kids.flat(Infinity).filter(x=>x!=null&&x!==false));return n;}
let announce;const say=t=>{clearTimeout(announce);live.textContent="";announce=setTimeout(()=>live.textContent=t,60);};
const size=t=>t.length>125?" l":t.length>62?" m":"";
const go_=(t,on)=>el("button",{type:"button",className:"go",on},t);
const link=(t,on)=>el("button",{type:"button",className:"link",on},t);
function marked(a,b,n){
  const kids=[];
  diff(a,b).forEach((p,i)=>{if(i)kids.push(" ");
    if(p.k==="same")kids.push(p.t);
    else if(p.k==="del")kids.push(el("del",{},el("span",{className:"sr"},"[removed: "),p.t,el("span",{className:"sr"},"]")));
    else kids.push(el("ins",{},el("span",{className:"sr"},"[added: "),p.t,el("span",{className:"sr"},"]")));});
  if(n&&changed(a,b))kids.push(el("sup",{className:"tag"},el("span",{className:"sr"},"changed after evidence "),String(n)));
  return kids;
}
function field(key,label,opts={}){
  const id="f-"+key,m=el("p",{className:"msg",id:id+"-m",role:"alert"});
  const t=el("textarea",{id,maxLength:220,value:S.fields[key]??opts.value??"","aria-describedby":id+"-m"+(opts.help?" "+id+"-h":"")});
  const count=el("span",{className:"count","aria-hidden":"true"},t.value.length+" / 220");
  t.addEventListener("input",()=>{count.textContent=t.value.length+" / 220";S.fields[key]=t.value;m.textContent="";t.removeAttribute("aria-invalid");save();});
  return{t,node:[opts.head?el("h1",{className:"ask",tabIndex:-1},el("label",{htmlFor:id},label)):el("label",{htmlFor:id,className:"k"},label),
    opts.help&&el("p",{className:"lead",id:id+"-h"},opts.help),t,el("div",{className:"under"},m,count)],
    fail(x){m.textContent=x;t.setAttribute("aria-invalid","true");t.focus();},read:()=>t.value.trim().replace(/\s+/g," ")};
}

/* ---------- the argument: always the largest thing on the page ---------- */
const NONE={claim:"No claim I’d defend yet.",reason:"No reason yet."};
function reasonLabel(c){if(c===S.pullman)return "My reason";return c.writer==="none"?"Why I can’t choose a writer yet":"My reason";}
function line(which,c,{before,after,n,edit,cut,fresh}={}){
  const now=after??c[which],was=before??now,isNew=changed(was,now);
  const text=!was&&!now?el("p",{className:"say none"},NONE[which]):el("p",{className:"say"+size(was+(isNew?now:""))+(fresh&&isNew?" fresh":""),id:now!==null&&!["record","p-record"].includes(S.stage)?"say-"+which:null},marked(was,now,n),!now&&isNew?el("span",{className:"sr"},". "+NONE[which]):null);
  return el("div",{className:"line"},el("div",{className:"top"},el("span",{className:"k"},which==="claim"?"My claim":reasonLabel(c)),
    edit&&el("div",{className:"pencil"},cut&&now&&el("button",{type:"button",className:"link scratch",on:cut,"aria-label":"Cross out my "+which},"Cross out"),el("button",{type:"button",className:"link",id:"edit-"+which,on:edit,"aria-label":(now?"Change my ":"Write a ")+which},now?"Change":"Write one"))),text);
}
const writerNote=c=>el("p",{className:"attribution"},c.writer==="none"?"Writer undecided":"Writer: "+WRITERS[c.writer]);
const argument=c=>el("div",{},c===S.letter&&["record","p-record"].includes(S.stage)?writerNote(c):null,line("claim",c),line("reason",c));

/* ---------- the source: always the blue field ---------- */
function letterSource(quiet){const w=S.letter.writer;return{quiet,kids:[el("p",{className:"stamp"},"Private letter   /   May 1886"),el("blockquote",{className:"quote"},"“"+QUOTE+"”"),
  w&&w!=="none"?el("p",{className:"writer"},"If written by "+WRITERS[w]):null,
  el("p",{className:"hide"},"The strikers want an eight-hour day. Someone writes to their brother about a possible compromise."),
  el("p",{className:"foot"},"Fictional letter for practice")]};}
function pullmanSource(quiet){return{quiet,kids:[el("h2",{},"Strikers’ statement, 1894"),
  el("p",{className:"fact"},"Workers at George Pullman’s rail car company asked a national union convention for help."),
  el("p",{className:"hide"},"They describe five reductions in “wages, in work, and in conditions of employment” between May and December 1893."),
  el("p",{className:"foot hide"},"A real document. ",el("a",{href:HANOVER,target:"_blank",rel:"noopener noreferrer"},"Read the excerpt (Hanover College)"))]};}
function evidenceSource(){const c=CARDS[S.card],n=S.letter.steps.length+(S.phase==="done"?0:1);return{kids:[el("span",{className:"num","aria-hidden":"true"},String(n)),el("h2",{},el("span",{className:"sr"},"Evidence "+n+": "),c.q),el("p",{className:"fact"},c.a),el("details",{},el("summary",{},"Read the letter again"),el("p",{},"“"+QUOTE+"”"),el("p",{},"May 1886. A private letter to a brother during a strike for an eight-hour day.")),el("p",{className:"foot"},"Fictional evidence for practice")]};}
function commissionSource(){return{kids:[el("h2",{},"U.S. Strike Commission, 1894, on rents"),el("p",{className:"fact"},"“While reducing wages the company made no reduction in rents.”"),
  el("h2",{},"On wages, September 1893 to May 1894"),el("p",{className:"fact"},"“The cut in wages during this period averaged about 25 per cent”"),
  el("details",{},el("summary",{},"Read the strikers’ words again"),el("p",{},"“"+RENT+"”"),el("p",{},"“"+WAGE+"”")),el("p",{className:"foot"},"Pages XXXIII and XXXV to XXXVI. ",el("a",{href:REPORT,target:"_blank",rel:"noopener noreferrer"},"Read the report"))]};}

/* ---------- stages ---------- */
const rows=(...b)=>el("div",{className:"rows"},b);
const row=(t,on,cls)=>el("button",{type:"button",className:cls||"",on},t);
const views={
  start(){return{source:letterSource(),body:[el("h1",{className:"ask",tabIndex:-1},"Whose words would ",el("em",{},"you trust?")),
    el("p",{className:"lead"},"Imagine either person wrote this letter. Whose account better supports the claim that many strikers would accept nine hours?"),
    rows(...[["super","A mill superintendent"],["comm","A strike committee member"],["none","I can’t choose yet"]].map(([k,t],i)=>row([el("span",{className:"letter","aria-hidden":"true"},["A","B","?"][i]),el("span",{},t),el("span",{className:"select","aria-hidden":"true"})],()=>{mark();if(S.letter.writer!==k)delete S.fields.reason;S.letter=Object.assign(freshCase(),{writer:k,claim:CLAIM,claim0:CLAIM});S.stage="reason";show();})))]};},
  reason(){const w=S.letter.writer,f=field("reason",w==="none"?"What makes it hard to choose?":`Why ${SHORT[w]}?`,{head:true,help:w==="none"?"What would you want to know before choosing?":"Write a reason you can test. What might this person know about the strikers?"});
    const keep=v=>{S.letter.reason=S.letter.reason0=v;go("ask");};
    return{source:letterSource(true),body:[f.node],acts:[go_("Keep these words",()=>{const v=f.read();v?keep(v):f.fail("Write a few words, or choose “I’m not sure why.”");}),link("I’m not sure why",()=>{delete S.fields.reason;keep("");})]};},
  ask(){const c=S.letter,used=c.steps.map(s=>s.card),first=!used.length;
    return{source:letterSource(true),body:[argument(c),el("h1",{className:"ask small",tabIndex:-1},first?"Which question tests your reasoning?":"What else would you check?"),
      first&&el("p",{className:"lead"},"Choose the detail most likely to change your mind."),
      rows(...Object.keys(CARDS).filter(k=>!used.includes(k)).map(k=>row(CARDS[k].q,()=>go("weigh",{card:k,draft:{claim:c.claim,reason:c.reason,writer:c.writer}},true))))],
      acts:first?null:[link("Finish instead",()=>go("depends"))]};},
  weigh(){return weigh(evidenceSource(),"Does your argument still hold?",null,c=>{
      const k=CARDS[S.card],pick=x=>typeof x==="string"?x:x[c.writer];
      return[el("div",{className:"read"},el("div",{},el("h3",{},"What this adds"),el("p",{},pick(k.help))),el("div",{},el("h3",{},"What’s still uncertain"),el("p",{},pick(k.hurt)))),el("p",{className:"note k"},"These are two possible readings of the original claim. You can disagree with either.")];},
      ()=>[S.letter.steps.length<Object.keys(CARDS).length?link("Ask another question",()=>go("ask")):null,S.letter.steps.length<Object.keys(CARDS).length?go_("Finish this case",()=>go("depends")):go_("Finish",()=>go("depends"))]);},
  depends(){const f=field("depends","What does your argument still depend on?",{head:true,help:"Name something you’d need to know or find."});
    const end=v=>{S.letter.depends=v;go("record");};
    return{source:letterSource(true),body:[argument(S.letter),el("div",{style:"height:26px"}),f.node],acts:[go_("See my argument",()=>{const v=f.read();v?end(v):f.fail("Write a few words, or choose “Not sure yet.”");}),link("Not sure yet",()=>end(""))]};},
  record(){return{source:{kids:[el("h2",{},"A prediction is different from an offer"),el("p",{className:"fact"},"It doesn’t say nine hours had been offered. It doesn’t report that anyone went back."),el("p",{className:"foot"},persisted?"Your writing stays in this tab. Save it before closing.":"Save a copy now. Your browser can’t retain this session.")]},
    body:[record(S.letter)],acts:[go_("Try a real 1894 statement",()=>go("p-pick")),...keepers()]};},
  "p-pick"(){return{source:pullmanSource(),body:[el("h1",{className:"ask",tabIndex:-1},"Which line would you rely on more to describe life at Pullman?"),
    rows(...[["rent","“"+RENT+"”"],["wage","“"+WAGE+"”"],["none","I can’t rank them yet"]].map(([k,t])=>row(t,()=>{mark();if(S.pullman.writer!==k)delete S.fields["p-reason"];S.pullman=Object.assign(freshCase(),{writer:k,claim:PICKS[k],claim0:PICKS[k]});S.stage="p-reason";show();},k==="none"?"":"q")))]};},
  "p-reason"(){const w=S.pullman.writer,f=field("p-reason",w==="none"?"What is missing?":"Why that line?",{head:true,help:w==="none"?"Waiting is a fair answer if you can say what you’d need.":"One sentence, in your own words."});
    const keep=v=>{S.pullman.reason=S.pullman.reason0=v;go("p-break");};
    return{source:twoLines(),body:[f.node],acts:[go_("Keep these words",()=>{const v=f.read();v?keep(v):f.fail("Write a few words, or choose “I’m not sure why.”");}),link("I’m not sure why",()=>{delete S.fields["p-reason"];keep("");})]};},
  "p-break"(){const c=S.pullman,f=field("p-break",c.writer==="none"?"What question would help you rank them?":"What could change your mind?",{head:true,help:"This time, you write it."});
    const next=v=>{S.pullman.question=v;go("p-weigh",{draft:{claim:c.claim,reason:c.reason,writer:c.writer}},true);};
    return{source:twoLines(),body:[argument(c),el("div",{style:"height:26px"}),f.node],acts:[go_("See what a commission found",()=>{const v=f.read();v?next(v):f.fail("Write a question, or choose “I can’t think of one.”");}),link("I can’t think of one",()=>next(""))]};},
  "p-weigh"(){const q=S.pullman.question;return weigh(commissionSource(),"Does your argument still hold?",q?el("p",{className:"lead"},el("b",{},"You asked: "),el("span",{className:"mine"},q)," The report may not answer it."):null,
      ()=>[el("div",{className:"read"},el("div",{},el("h3",{},"What an average can’t tell you"),el("p",{},"The 25% figure is an average. It can’t tell us which workers lost 30–70%. Check that the groups and dates match before comparing.")),
        el("div",{},el("h3",{},"Who the commission heard"),el("p",{},"The report supports the rent claim. Both workers and managers testified. We’d still want to know which records the commission checked."))),
        el("p",{className:"note"},"Both lines come from people asking for help. That is a reason to check them. It isn’t proof that either is false.")],
      ()=>[go_("See my full record",()=>go("p-record"))]);},
  "p-record"(){return{source:{kids:[el("h2",{},"Your reading record"),el("p",{className:"fact"},"Say what your argument rests on. Then ask what could break it."),el("p",{className:"foot"},persisted?"Your writing stays in this tab. Save it before closing.":"Save a copy now. Your browser can’t retain this session.")]},body:[el("div",{className:"acts"},keepers(true)),record(S.letter,"The 1886 practice letter"),record(S.pullman,"The 1894 Pullman statement")],acts:[link("Back to the top",()=>{scrollTo(0,0);app.querySelector(".acts button").focus();})]};}
};
function twoLines(){return{kids:[el("h2",{},"Strikers’ statement, 1894"),el("p",{className:"fact"},"“"+RENT+"”"),el("p",{className:"fact",style:"margin-top:12px!important"},"“"+WAGE+"”")]};}

/* Weighing evidence. The draft is separate from the argument until the student keeps it. */
function weigh(source,ask,extra,after,next){
  const c=C(),n=inP()?1:S.letter.steps.length+(S.phase==="done"?0:1);
  if(S.phase==="done"){const s=c.steps[c.steps.length-1];
    return{source,undo:true,body:[el("h1",{className:"sr",tabIndex:-1},s.kind==="kept"?"You kept your argument":"You changed your argument"),!inP()&&writerNote(c),stepLines(s,c,n,false),s.kind==="kept"?el("div",{className:"line"},el("span",{className:"k"},"Why it still stands"),el("p",{className:"say l"+(s.why?"":" none")},s.why||"Not sure, keeping it for now.")):null,after(c)],acts:next()};}
  const d=S.draft,b={claim:c.claim,reason:c.reason},dirty=changed(b.claim,d.claim)||changed(b.reason,d.reason)||d.writer!==c.writer;
  const editing=S.phase.startsWith("edit-")?S.phase.slice(5):null;
  if(editing==="writer")return{source,body:[el("h1",{className:"ask",tabIndex:-1},"Whose letter would you use now?"),rows(...["super","comm","none"].map(k=>row(k==="none"?"I can’t choose yet":WRITERS[k][0].toUpperCase()+WRITERS[k].slice(1),()=>{d.writer=k;S.phase="choose";show("#edit-writer");say("Writer: "+WRITERS[k]);})))],acts:[link("Cancel",()=>{S.phase="choose";show("#edit-writer");})]};
  if(editing){const f=field("edit",editing==="claim"?"My claim":"My reason",{value:d[editing]});
    const close=()=>{delete S.fields.edit;S.phase="choose";};
    const apply=v=>{if(v===d[editing]){f.fail("Nothing has changed yet. Edit it, or cancel.");return;}
      d[editing]=v;S.fresh=editing;close();show(dirtyNow()?"#keep":"#edit-"+editing);
      say(v?"My "+editing+" now reads: "+v:"Crossed out. "+NONE[editing]);};
    const dirtyNow=()=>changed(b.claim,d.claim)||changed(b.reason,d.reason)||d.writer!==c.writer;
    f.t.addEventListener("keydown",e=>{if(e.isComposing)return;if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();apply(f.read());}if(e.key==="Escape"){e.preventDefault();close();show("#edit-"+editing);}});
    return{source,focus:"textarea",body:[el("div",{className:"line"},f.node,el("div",{className:"edit"},go_("Done",()=>apply(f.read())),link("Cancel",()=>{close();show("#edit-"+editing);}),d[editing]?link("Cross it all out",()=>apply("")):null)),
      line(editing==="claim"?"reason":"claim",c,{before:b[editing==="claim"?"reason":"claim"],after:d[editing==="claim"?"reason":"claim"],n})]};}
  if(S.phase==="why"){const f=field("why",c.claim?"Why does it still stand?":"Why are you holding off?",{head:true});
    const end=v=>{delete S.fields.why;commit({kind:"kept",why:v});};
    return{source,body:[argument(c),el("div",{style:"height:22px"}),f.node],acts:[go_("Save my defense",()=>{const v=f.read();v?end(v):f.fail("Write a few words, or choose “Not sure, keeping it.”");}),link("Not sure, keeping it",()=>end("")),link("Cancel",()=>{S.phase="choose";show("#stands");})]};}
  const fresh=S.fresh;delete S.fresh;
  const ed=w=>()=>{S.phase="edit-"+w;S.fields.edit=d[w];show();};
  const cross=key=>()=>{d[key]="";S.fresh=key;show("#keep");say("Crossed out. "+NONE[key]);};
  return{source,body:[el("h1",{className:"ask small",style:"margin-top:0",tabIndex:-1},ask),extra,
      !inP()&&writerNote(d),
      line("claim",c,{before:b.claim,after:d.claim,n,edit:ed("claim"),cut:cross("claim"),fresh:fresh==="claim"}),
      line("reason",inP()?c:{...c,writer:d.writer},{before:b.reason,after:d.reason,n,edit:ed("reason"),cut:cross("reason"),fresh:fresh==="reason"}),
      inP()?null:el("p",{className:"note"},d.writer!==c.writer?["You’ve switched from ",el("b",{},WRITERS[c.writer])," to ",el("b",{},WRITERS[d.writer]),". "]:null,el("button",{type:"button",className:"link",id:"edit-writer",on:()=>{S.phase="edit-writer";show();}},"Use a different writer"))],
    acts:dirty?[el("button",{type:"button",className:"go",id:"keep",on:()=>commit({kind:"changed",why:""})},"Keep these changes"),link("Undo",()=>{S.draft={claim:c.claim,reason:c.reason,writer:c.writer};show();say("Changes undone.");})]
      :[el("button",{type:"button",className:"go",id:"stands",on:()=>{S.phase="why";show();}},c.claim?"It still stands":"I’m still undecided")]};
}
function commit(x){
  const c=C(),d=S.draft;mark();
  c.steps.push({...x,card:S.card,q:inP()?(c.question||""):CARDS[S.card].q,claim:[c.claim,d.claim],reason:[c.reason,d.reason],writer:[c.writer,d.writer]});
  c.claim=d.claim;c.reason=d.reason;c.writer=d.writer;S.phase="done";S.draft=null;show();
}
function stepLines(s,c,n,fresh){return[line("claim",c,{before:s.claim[0],after:s.claim[1],n,fresh}),line("reason",c,{before:s.reason[0],after:s.reason[1],n,fresh})];}

/* ---------- the finished record ---------- */
function record(c,title){
  const p=c===S.pullman,items=[];
  const words_=(t,none)=>el("p",{className:"mine"},t||el("i",{},none));
  items.push(el("li",{},el("span",{className:"n","aria-hidden":"true"},"–"),el("div",{},el("p",{className:"ev"},el("b",{},p?"First, you wrote":"First, about "+(c.steps[0]?.writer[0]==="none"||(!c.steps.length&&c.writer==="none")?"either writer":SHORT[c.steps[0]?.writer[0]||c.writer])+"’s letter, you wrote")),words_(c.claim0,""),words_(c.reason0,NONE.reason))));
  c.steps.forEach((s,i)=>{const cl=changed(...s.claim),re=changed(...s.reason);
    items.push(el("li",{},el("span",{className:"n","aria-hidden":"true"},String(i+1)),el("div",{},
      el("p",{className:"ev"},p?[el("b",{},"You read the commission’s findings. "),s.q?"You had asked: “"+s.q+"” ":"","It found no reduction in rents, and wage cuts averaging about 25 percent."]:[el("b",{},s.q+" "),CARDS[s.card].a]),
      s.kind==="kept"?[el("p",{className:"mine"},el("b",{},"You kept it. "),s.why||el("i",{},"Not sure, keeping it for now."))]:[cl?el("p",{className:"mine"},marked(...s.claim,i+1)):null,re?el("p",{className:"mine"},marked(...s.reason,i+1)):null,s.writer[0]!==s.writer[1]?el("p",{className:"ev"},"You switched from "+WRITERS[s.writer[0]]+" to "+WRITERS[s.writer[1]]+"."):null])));});
  return el("article",{className:"case"},el("p",{className:"k"},title||"The 1886 practice letter"),el(title&&p?"h2":"h1",{className:"ask",tabIndex:-1},"What I’d defend now"),el("p",{className:"sourceQuote"},p?["“"+RENT+"”",el("br"),"“"+WAGE+"”"]:["“"+QUOTE+"” ",el("small",{},"(Fictional)")]),argument(c),
    p?null:el("div",{className:"line",style:"border-top:0"},el("span",{className:"k"},"It depends on"),el("p",{className:"say l"+(c.depends?"":" none")},c.depends||"Not sure yet.")),
    el("h2",{className:"ask small"},"How I got here"),el("ol",{className:"trail"},items));
}
function plain(){
  const one=(c,title,p)=>{const o=[title,"",...(p?["“"+RENT+"”","“"+WAGE+"”",HANOVER,REPORT]:["“"+QUOTE+"”"]),"","WHAT I'D DEFEND NOW","Claim: "+(c.claim||NONE.claim),"Reason: "+(c.reason||NONE.reason)];
    if(!p)o.push("Writer: "+WRITERS[c.writer],"It depends on: "+(c.depends||"Not sure yet."));
    o.push("","HOW I GOT HERE","First claim: "+c.claim0,"First reason: "+(c.reason0||NONE.reason));
    c.steps.forEach((s,i)=>{o.push("",`${i+1}. `+(p?"Commission findings: no reduction in rents; wage cuts averaging about 25 percent."+(s.q?" My question: "+s.q:""):s.q+" "+CARDS[s.card].a));
      if(s.kind==="kept")o.push("   Kept it. "+(s.why||"Not sure, keeping it for now."));
      else{for(const k of["claim","reason"])if(changed(...s[k]))o.push("   "+(k==="claim"?"Claim":"Reason")+" was: "+(s[k][0]||"(none)"),"   "+(k==="claim"?"Claim":"Reason")+" now: "+(s[k][1]||"(crossed out)"));
        if(s.writer[0]!==s.writer[1])o.push("   Writer: from "+WRITERS[s.writer[0]]+" to "+WRITERS[s.writer[1]]);}});return o.join("\n");};
  const out=[one(S.letter,"SAME WORDS: the 1886 practice letter (invented)",false)];
  if(S.stage==="p-record")out.push(one(S.pullman,"SAME WORDS: the 1894 Pullman statement",true));
  return out.join("\n\n----------\n\n")+"\n";
}
function keepers(end){return[
  end?go_("Copy my record",copy):link("Copy",copy),
  link("Print",()=>print()),
  link("Save as a file",()=>{const u=URL.createObjectURL(new Blob([plain()],{type:"text/plain"}));const a=el("a",{href:u,download:"same-words.txt"});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1e3);say("Download requested.");})];}
async function copy(e){const b=e.currentTarget,t=b.textContent;try{await navigator.clipboard.writeText(plain());b.textContent="Copied";say("Copied.");setTimeout(()=>b.textContent=t,1800);}
  catch{const d=el("dialog",{"aria-label":"Copy your record"},el("p",{},"Copy the text below."),el("textarea",{value:plain(),readOnly:true,"aria-label":"Your record"}),el("div",{className:"acts"},go_("Close",()=>{d.close();d.remove();})));document.body.append(d);d.showModal();d.querySelector("textarea").select();}}

/* ---------- drawing ---------- */
const labels={
  start:"Choose a writer",reason:"Give a reason",ask:"Ask a question",weigh:"Weigh the evidence",
  depends:"Name a limit",record:"Your argument","p-pick":"Compare two claims","p-reason":"Give a reason","p-break":"Ask a question","p-weigh":"Weigh the evidence","p-record":"Your record"
};
function help(){
  document.getElementById("help").showModal();
}
function show(focus){
  save();
  const v=views[S.stage](),src=v.source;
  clearTimeout(announce);live.textContent="";
  const bar=el("div",{className:"bar"},S.back.length?link(v.undo?"Undo":"Back",goBack):null,S.stage!=="start"?link("Start over",()=>document.getElementById("reset").showModal()):null);
  const first=S.stage==="start", part=inP()?"02":"01";
  app.dataset.stage=S.stage;
  app.replaceChildren(
    el("aside",{className:"source"+(src.quiet?" quiet":""),"aria-label":"Source"},el("div",{className:"in"},el("div",{className:"mast"}, el("p",{className:"name"},"Same ",el("em",{},"Words")),first?link("How it works",help):null),el("div",{className:"panel"},src.kids),first?skyline():null)),
    el("main",{className:"work"},bar,el("div",{className:"body"},el("div",{className:"way"},el("span",{},"Part "+part+" / 02"),labels[S.stage]),v.body,
      v.acts?el("div",{className:"acts"},v.acts):null,
      first&&el("p",{className:"introNote"},"Test your reasoning here, then try it on a real document."),
      !persisted&&el("p",{className:"msg"},"This browser can’t save progress. Keep this page open until you save your record."))));
  const target=focus&&app.querySelector(focus)||v.focus&&app.querySelector(v.focus)||app.querySelector("main h1");
  if(booted||focus){target?.focus({preventScroll:true});if(target?.tagName==="TEXTAREA")target.setSelectionRange(target.value.length,target.value.length);}

  if(focus||v.focus){
    const w=v.focus?target.closest(".line"):app.querySelector(".fresh");
    (w||target)?.scrollIntoView({block:"center"});
    if(w&&target&&target.id==="keep"&&target.getBoundingClientRect().bottom-w.getBoundingClientRect().top<innerHeight-40){
      const offset=target.getBoundingClientRect().bottom-innerHeight+20;if(offset>0)scrollBy(0,offset);
    }
  }
  else scrollTo(0,0);
}
let booted=false;
document.getElementById("erase").addEventListener("click",()=>{try{sessionStorage.removeItem(KEY);}catch{}S=freshState();document.getElementById("reset").close();show();});
try {show();}catch(err){
  if(!S.stage||S.stage==="start")throw err;
  S=freshState();show();say("Unable to restore the prior session.");
}
booted=true;
