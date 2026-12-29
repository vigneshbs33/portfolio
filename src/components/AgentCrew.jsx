'use client';
// The crew console: five named agents build the page from white, then stay on as real tools.
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {AGENTS,GLYPHS,createCrew} from './crew-engine';
import {isBot} from './is-bot';

const Glyph=({id,size=16})=><svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={GLYPHS[id]}/></svg>;

// What the Personal Agent knows: only what this site and the resume say.
const KB=[
 {k:['who','about','intro','introduce','yourself','vignesh','summary','person'],a:'Vignesh B S is an Information Science undergraduate in Bengaluru who builds ML and automation systems and takes them all the way to production. He works hands-on with LLMs, agent workflows and computer vision, and is most interested in automating work that people should not be doing by hand. 15+ national and international hackathon wins.',to:'#intro'},
 {k:['ml','machine','learning','model','models','neural','pytorch','tensorflow','xgboost','scikit','vision','computer','deep'],a:'Machine learning is core to his work: an XGBoost risk classifier with SHAP explanations (85% F1) in Outsurance, YOLOv12s fine-tuned on RDD2022 in GARUDA, and ML pipelines and model serving at LessonPlan. Tools: PyTorch, TensorFlow, scikit-learn, XGBoost, YOLO, OpenCV and OCR.',to:'#selected-work'},
 {k:['strength','strengths','good','best','speciality','specialty','expert','expertise','focus'],a:'Core strengths: automation, machine learning, LLMs and prompt engineering, agentic and RAG systems, computer vision, Python, Java and SQL.',to:'#crew'},
 {k:['certification','certifications','certificate','certificates','course','courses','workshop','ibm','google','icp','iiit','blockchain'],a:'Certifications and training: ICP HUB India and IIIT Bengaluru Web3 and Blockchain Developer Workshop (Oct 2024), IBM SkillsBuild on project lifecycle and AI agents, and Google Cloud Skill Build AI and ML labs.',to:null,href:'/resume'},
 {k:['outsurance','insurance','xgboost','gemma','health'],a:'Outsurance reads unstructured medical history with a local LLM (Gemma 3), feeds the severity score into an XGBoost risk classifier (4 tiers, 85% F1, SHAP explanations), then ranks the top 5 plans with Cosine-KNN.',to:'#selected-work'},
 {k:['edits','easy','editseasy','video','editor','editing','moovi','harness','vibe','prompt'],a:'Edits Easy is an end-to-end agentic editing studio and an agent harness anyone can use. Upload any video and edit it by prompt. Moovi, the main agent, runs a crew of sub-agents (Watcher, Cutout, Director, Designer, Motion, Sound and Critic) that each do their own work. The idea is prompt editing, or vibe editing: prompt engineering for video. See editseasy.com.',to:'#selected-work'},
 {k:['garuda','road','yolo','cctv','dashcam','pothole'],a:'GARUDA fine-tunes YOLOv12s on RDD2022 to score road damage and forecast when a road will fail. It runs on the edge over existing CCTV and dashcam feeds and sends about 2 KB of JSON instead of video.',to:'#selected-work'},
 {k:['sparsh','classroom','teacher','tts','mukthi','3d'],a:'Sparsh Mukthi is a voice-driven 3D AI classroom where students can interrupt the AI teacher. It routes between Gemini, Claude and GPT-4o and serves Orpheus-TTS voices through FastAPI.',to:'#selected-work'},
 {k:['project','projects','built','build','made','portfolio'],a:'Four main projects: Edits Easy, an agentic video-editing studio and agent harness; Outsurance, an AI health-insurance advisor; GARUDA, edge computer vision for road safety; and Sparsh Mukthi, a voice-driven 3D AI classroom. More are on GitHub.',to:'#selected-work'},
 {k:['experience','job','jobs','intern','internship','lessonplan','gyanedge','openintervue','fidelity','company','role','work','works','working'],a:'AI Systems Developer at LessonPlan (Nov 2025 to present), Lead Developer at GyanEdge (part-time, Mar 2025 to present), QA Engineer intern at OpenIntervue (May to Jul 2025), and an upcoming internship at Fidelity Investments.',to:'#experience'},
 {k:['award','awards','hackathon','hackathons','win','won','wins','achievement','achievements','prize'],a:'Hackathon results include the Fidelity Investments India Hackathon 2026, TECH4BHARAT at GAVS 2026, Hack-Aventus 3.0, the Infinity Code Hackathon and wHACKiest 2026 at MS Ramaiah Institute of Technology (winner at each), and the Google Maps Platform Awards.',to:'#achievements'},
 {k:['agent','agents','agentic','automation','rag','llm','ai'],a:'Agents and automation are the focus: RAG pipelines and agent workflows at LessonPlan, model routing in Sparsh Mukthi, and the five agents that drew this page.',to:'#crew'},
 {k:['skill','skills','stack','tech','tools','languages','know','python','react'],a:'PyTorch, TensorFlow, XGBoost, YOLO and OpenCV for models; RAG, LLM integration and agentic tool use for automation; Next.js, React, TypeScript, FastAPI and Node.js for products; Docker, CI/CD and PostgreSQL in production.',to:'#crew'},
 {k:['contact','email','mail','hire','reach','talk','linkedin','github','connect'],a:'Email vignesh.bs06@gmail.com, or find him on GitHub as vigneshbs33 and on LinkedIn as vigneshbs-dev.',to:'#contact'},
 {k:['study','studies','education','college','university','degree','bit','cgpa','student'],a:'B.E. in Information Science at Bangalore Institute of Technology, 2024 to 2028, with a CGPA of 9.0 out of 10.',to:null,href:'/resume'},
 {k:['where','location','based','bengaluru','bangalore','live','city','from'],a:'Bengaluru, India.',to:'#intro'},
 {k:['resume','cv'],a:'The public resume is on the Resume page, as a PDF you can download.',to:null,href:'/resume'}
];
function answer(q){
 const words=q.toLowerCase().match(/[a-z0-9]+/g)||[];let best=null,score=0;
 for(const e of KB){const s=words.reduce((n,w)=>n+(e.k.includes(w)?2:e.k.some(k=>w.length>3&&k.startsWith(w))?1:0),0);if(s>score){score=s;best=e}}
 return best||{a:"I only know what is on this site and in the resume. Try asking who he is, what he has built, his ML work, experience, hackathons, skills, certifications, education or how to contact him.",to:null};
}
const SUGGEST=['Who is he?','What has he built?','His ML work','Hackathon wins'];

export default function AgentCrew({paused=false}){
 const layer=useRef(null),engine=useRef(null),bar=useRef(null),pct=useRef(null);
 const [phase,setPhase]=useState('off'); // off | building | ready | closed
 const [run,setRun]=useState(true),[fast,setFast]=useState(false),[logLine,setLog]=useState('');
 const [open,setOpen]=useState(null),[expanded,setExpanded]=useState(false),[complete,setComplete]=useState(false);
 const reducedRef=useRef(false);

 useEffect(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;reducedRef.current=reduced;
  let closed=false;try{closed=sessionStorage.getItem('crew-closed')==='1'}catch{}
  const root=document.querySelector('.portfolio');
  if(!root||!layer.current){document.documentElement.classList.remove('crew-boot');return}
  // The build plays every time the home page loads (unless Skip was pressed this session), and never for crawlers or speed tests.
  const build=!reduced&&!closed&&!isBot();
  const small=innerWidth<720;
  let e,started=false,t1,t2,t3,iv;
  const boot=()=>{
   e=createCrew({root,layer:layer.current,small,reduced,build,
    onProgress:(d,t)=>{const p=d/t;if(bar.current)bar.current.style.transform=`scaleX(${p})`;if(pct.current)pct.current.textContent=Math.round(p*100)+'%';
     const hero=e?.state.sections.find(x=>x.el.querySelector('h1'))||e?.state.sections[0];if(hero&&hero.judged===true)setPhase(ph=>ph==='building'?'ready':ph)},
    onLog:setLog,
    onBuilt:(id,n)=>{const c=document.querySelector(`[data-crew-count="${id}"]`);if(c)c.textContent=n},
    onComplete:()=>{setComplete(true);setPhase(ph=>ph==='closed'?ph:'ready');setLog('')}});
   engine.current=e;setComplete(!build);setPhase(build?'building':(closed?'closed':'ready'));
   const go=()=>{if(started)return;started=true;e.start()};
   // start once the hand loader has gone; it reports through this event
   addEventListener('portfolio-hand-seed',go,{once:true});
   t1=setTimeout(go,15000);
   iv=setInterval(()=>{if(!document.querySelector('.hl')&&performance.now()>2200){go();clearInterval(iv)}},250);
  };
  // wait a moment so layout has settled before the page is measured
  // A plain timer backs up the frame callback, which never fires on a page that is not being painted.
  let booted=false;const run=()=>{if(booted)return;booted=true;boot()};
  t2=setTimeout(()=>{requestAnimationFrame(run);t3=setTimeout(run,250)},60);
  const openFromPage=ev=>{setOpen(ev.detail);setPhase(ph=>{if(ph==='closed'||ph==='building'){engine.current?.skip();setComplete(true);return 'ready'}return ph})};
  addEventListener('crew-open',openFromPage);
  return()=>{clearTimeout(t1);clearTimeout(t2);clearTimeout(t3);clearInterval(iv);removeEventListener('crew-open',openFromPage);engine.current?.destroy();engine.current=null};
 },[]);

 useEffect(()=>{engine.current?.setPaused(!run||paused)},[run,paused]);
 useEffect(()=>{engine.current?.setSpeed(fast?2:1)},[fast]);
 useEffect(()=>{if(!open)return;const k=e=>{if(e.key==='Escape')setOpen(null)};addEventListener('keydown',k);return()=>removeEventListener('keydown',k)},[open]);

 const skip=()=>{engine.current?.skip();setComplete(true);setExpanded(false);setPhase('ready');setLog('')};
 const close=()=>{engine.current?.skip();setOpen(null);setPhase('closed');try{sessionStorage.setItem('crew-closed','1')}catch{}};
 const reopen=()=>{setPhase('ready');setComplete(true);try{sessionStorage.removeItem('crew-closed')}catch{}};

 return <>
  <div className="crew-layer" ref={layer} aria-hidden="true"/>
  {phase==='closed'&&<button className="crew-ui crew-chip" onClick={reopen} aria-label="Show the agent crew"><span className="crew-faces" aria-hidden="true">{AGENTS.map(a=><i key={a.id} style={{'--c':a.color}}><Glyph id={a.id} size={11}/></i>)}</span>Agents</button>}
  {(phase==='building'||phase==='ready')&&<div className={'crew-ui crew-island'+(expanded||open?' is-open':'')+(complete?' is-done':'')} role="group" aria-label="Agent crew"
   onMouseEnter={()=>setExpanded(true)} onMouseLeave={()=>setExpanded(false)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setExpanded(false)}}>
   <button className="island-faces" onClick={()=>setExpanded(!expanded)} aria-expanded={expanded||!!open} aria-label={expanded?'Collapse the agent crew':'Expand the agent crew'}>
    {AGENTS.map(a=><i key={a.id} style={{'--c':a.color}}><Glyph id={a.id} size={10}/></i>)}
   </button>
   {complete?<span className="island-label">Agents</span>:<b className="island-pct" ref={pct}>0%</b>}
   <div className="island-more"><div>
    {phase==='ready'
     ?AGENTS.map(a=><button key={a.id} style={{'--c':a.color}} className={'island-agent'+(open===a.id?' on':'')} onClick={()=>setOpen(open===a.id?null:a.id)} aria-label={a.name+': '+a.tool} aria-expanded={open===a.id}><Glyph id={a.id} size={12}/><span>{a.short}</span></button>)
     :<span className="island-log">{logLine||'Five agents are building the page'}</span>}
    {!complete&&<button className="island-btn" onClick={()=>setRun(!run)} aria-pressed={!run}>{run?'Pause':'Resume'}</button>}
    {!complete&&<button className="island-btn crew-hide-sm" onClick={()=>setFast(!fast)} aria-pressed={fast} aria-label={fast?'Normal speed':'Double speed'}>{fast?'2×':'1×'}</button>}
    <button onClick={close} aria-label="Hide the agent crew" className="island-btn crew-x"><svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2 2l8 8M10 2 2 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg></button>
   </div></div>
   {!complete&&<button className="island-skip" onClick={skip} title="Skip the build and show the whole site">Skip<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2.5 2.5 6.5 6l-4 3.5zM7.5 2.5 11 6l-3.5 3.5" fill="currentColor"/></svg></button>}
  </div>}
  {open&&phase==='ready'&&<CrewPanel id={open} engine={engine} reduced={reducedRef.current} onClose={()=>setOpen(null)}/>}
 </>;
}

function CrewPanel({id,engine,reduced,onClose}){
 const a=AGENTS.find(x=>x.id===id);
 return <section className="crew-ui crew-panel" style={{'--c':a.color}} role="dialog" aria-label={a.name}>
  <header><span className="crew-avatar"><Glyph id={id} size={18}/></span><div><strong>{a.name}</strong><small>{a.job}</small></div><button onClick={onClose} aria-label="Close" className="crew-x"><svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2 2l8 8M10 2 2 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg></button></header>
  {id==='personal'&&<AskTool engine={engine}/>}
  {id==='scout'&&<FindTool engine={engine}/>}
  {id==='frontend'&&<DevTool engine={engine} reduced={reduced}/>}
  {id==='designer'&&<DesignTool engine={engine} reduced={reduced}/>}
  {id==='judge'&&<JudgeTool engine={engine}/>}
 </section>;
}

function AskTool({engine}){
 const [q,setQ]=useState(''),[res,setRes]=useState(null),[about,setAbout]=useState(false);const input=useRef(null);
 useEffect(()=>{input.current?.focus({preventScroll:true})},[]);
 useEffect(()=>{if(!about)return;const k=e=>{if(e.key==='Escape'){e.stopPropagation();setAbout(false)}};addEventListener('keydown',k,true);return()=>removeEventListener('keydown',k,true)},[about]);
 const ask=text=>{const t=(text??q).trim();if(!t)return;const r=answer(t);setRes({q:t,...r});if(r.to)engine.current?.ask(r.to,'here it is')};
 return <div className="crew-tool">
  <form onSubmit={e=>{e.preventDefault();ask()}} className="crew-input"><input ref={input} value={q} onChange={e=>setQ(e.target.value)} placeholder="Ask about Vignesh" aria-label="Ask the Personal Agent about Vignesh"/><button type="submit" aria-label="Ask"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h13M13 6.5 18.5 12 13 17.5"/></svg></button></form>
  {!res&&<div className="crew-chips">{SUGGEST.map(s=><button key={s} onClick={()=>{setQ(s);ask(s)}}>{s}</button>)}</div>}
  {res&&<div className="crew-answer" aria-live="polite"><p>{res.a}</p>{res.href&&<a href={res.href}>Open the resume page</a>}<small>Answered from this site. Nothing leaves your browser.</small></div>}
  <button className="crew-more" onClick={()=>setAbout(true)}>More about Vignesh <span aria-hidden="true">↗</span></button>
  {about&&createPortal(<div className="crew-ui crew-about-wrap" onClick={e=>{if(e.target===e.currentTarget)setAbout(false)}}><div className="crew-about" role="dialog" aria-modal="true" aria-label="About Vignesh B S">
   <button className="crew-x crew-about-x" onClick={()=>setAbout(false)} aria-label="Close"><svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2 2l8 8M10 2 2 10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg></button>
   <h3>About Vignesh</h3>
   <p>Information Science undergraduate who builds ML and automation systems and takes them all the way to production.</p>
   <p>Hands-on with LLMs, agent workflows and computer vision, and most interested in automating work that people shouldn’t be doing by hand. <strong>15+ national and international hackathon wins.</strong></p>
   <h4>Core strengths</h4>
   <ul>{['Automation','Machine Learning','LLMs & Prompt Engineering','Agentic & RAG Systems','Computer Vision','Python','Java','SQL'].map(x=><li key={x}>{x}</li>)}</ul>
   <div className="crew-about-links"><a href="/resume">Resume</a><a href="/contact">Say hello</a><a href="/achievements">Achievements</a></div>
  </div></div>,document.body)}
 </div>;
}

function FindTool({engine}){
 const [q,setQ]=useState(''),[res,setRes]=useState(null);const input=useRef(null);
 useEffect(()=>{input.current?.focus({preventScroll:true})},[]);
 const find=()=>{const r=engine.current?.find(q)||[];setRes(r);if(r.length)engine.current?.show(r)};
 return <div className="crew-tool">
  <form onSubmit={e=>{e.preventDefault();find()}} className="crew-input"><input ref={input} value={q} onChange={e=>setQ(e.target.value)} placeholder="Find on this page, e.g. YOLO" aria-label="Find text on this page"/><button type="submit" aria-label="Find"><Glyph id="scout" size={15}/></button></form>
  {res&&(res.length?<ol className="crew-results">{res.map((r,i)=><li key={i}><button onClick={()=>engine.current?.show([r])}>{r.snippet}</button></li>)}</ol>:<p className="crew-empty">Nothing on this page matches “{q}”.</p>)}
  {!res&&<p className="crew-empty">The scout splits into several cursors to point at each match, then merges back.</p>}
 </div>;
}

function DevTool({engine,reduced}){
 const [s,setS]=useState(null);
 useEffect(()=>{const up=()=>setS(engine.current?.stats());up();const t=setInterval(up,1000);return()=>clearInterval(t)},[engine]);
 if(!s)return null;
 return <div className="crew-tool">
  <dl className="crew-stats"><div><dt>Elements</dt><dd>{s.elements.toLocaleString()}</dd></div><div><dt>Loaded in</dt><dd>{s.load?s.load.toFixed(2)+' s':'—'}</dd></div><div><dt>Frame rate</dt><dd>{s.fps} fps</dd></div><div><dt>Transferred</dt><dd>{s.kb.toLocaleString()} KB</dd></div><div><dt>Layers built</dt><dd>{s.layers}</dd></div><div><dt>Sections</dt><dd>{s.sections}</dd></div></dl>
  {!reduced&&<button className="crew-action" onClick={()=>engine.current?.rebuild()}>Rebuild the section in view</button>}
  <small className="crew-note">Measured live in your browser.</small>
 </div>;
}

function DesignTool({engine,reduced}){
 const [bp,setBp]=useState(()=>typeof document!=='undefined'&&document.documentElement.classList.contains('crew-blueprint'));
 const toggle=()=>{const v=!bp;setBp(v);document.documentElement.classList.toggle('crew-blueprint',v)};
 return <div className="crew-tool">
  <button className="crew-switch" role="switch" aria-checked={bp} onClick={toggle}><span><b>Blueprint view</b><small>Outlines every box on the page and lays the grid over it.</small></span><i aria-hidden="true"/></button>
  {!reduced&&<button className="crew-action" onClick={()=>engine.current?.repaint()}>Repaint the section in view</button>}
 </div>;
}

function JudgeTool({engine}){
 const [r,setR]=useState(null),[busy,setBusy]=useState(false);
 const review=async()=>{setBusy(true);const x=await engine.current?.review();setR(x);setBusy(false)};
 return <div className="crew-tool">
  <button className="crew-action" onClick={review} disabled={busy}>{busy?'Reviewing…':r?'Review again':'Review the section in view'}</button>
  {r&&<div className="crew-report" aria-live="polite"><p><b>{r.passed} of {r.checks.length}</b> checks passed in {r.section}</p><ul>{r.checks.map((c,i)=><li key={i} className={c.ok?'ok':'bad'}><span aria-hidden="true">{c.ok?'✓':'!'}</span>{c.ok?c.text:c.bad}</li>)}</ul></div>}
 </div>;
}
