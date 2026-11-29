import React,{useEffect,useRef,useState} from 'react';
const roles=[
 {company:'Fidelity Investments',role:'Upcoming Intern',date:'Upcoming',type:'Selected through campus placement',bullets:['Selected through campus placement for a two-month internship.']},
 {company:'LessonPlan',role:'AI Systems Developer',date:'Nov 2025 to Present',type:'AI systems',bullets:['Build and ship AI features for an EdTech platform: ML pipelines, agent workflows and RAG.','Own model serving, CI/CD and monitoring in production.']},
 {company:'GyanEdge',role:'Lead Developer',date:'Mar 2025 to Present',type:'Part-Time',bullets:['Lead development of a real-time online assessment platform on Supabase, from research and design through testing and release.']},
 {company:'OpenIntervue',role:'QA Engineer',date:'May 2025 to Jul 2025',type:'Intern',bullets:['Tested a live LLM interview platform for accuracy and consistency; wrote automated test plans and tracked latency.']}
];
function WorkGlyph({i}){return <svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">{i===0?<><path d="M9 30V10h22v20M14 16h12M14 22h12M14 30v-5h12v5"/><path d="M6 30h28"/></>:i===1?<><rect x="5" y="8" width="30" height="23" rx="3"/><path d="M10 15l5 5-5 5M20 25h10M16 4v4M25 4v4M16 31v5M25 31v5"/></>:i===2?<><path d="M6 12l14-5 14 5-14 5-14-5M9 17v10l11 6 11-6V17M20 17v16"/></>:<><path d="M12 5h16v6h5v24H7V11h5zM12 5v7h16V5M12 21l4 4 12-8M12 30h16"/></>}</g></svg>}

export default function WorkExperience(){
 const [opened,setOpened]=useState(1),host=useRef(null);
 useEffect(()=>{
  const el=host.current;if(!el)return;
  const ledger=el.querySelector('.work-ledger'),line=el.querySelector('.work-line');
  const rows=[...el.querySelectorAll('.work-row')],pins=rows.map(r=>r.querySelector('.work-pin'));
  const mq=matchMedia('(prefers-reduced-motion:reduce)');
  let raf=0,geo=null,cur=0,last=0;

  // The line is laid out from the real pin positions, so it always runs through their centres.
  // Exact rects, minus each row's current reveal translate, so rounding and the rise animation never skew it.
  const measure=()=>{
   const L=ledger.getBoundingClientRect();
   geo=pins.map((p,i)=>{
    const r=p.getBoundingClientRect(),m=new DOMMatrix(getComputedStyle(rows[i]).transform);
    return {x:r.left+r.width/2-L.left-m.m41,y:r.top+r.height/2-L.top-m.m42};
   });
   line.style.setProperty('--line-x',geo[0].x+'px');
   line.style.setProperty('--line-top',geo[0].y+'px');
   line.style.setProperty('--line-len',(geo[geo.length-1].y-geo[0].y)+'px');
  };

  const tick=now=>{
   raf=0;
   const dt=Math.min(64,now-(last||now));last=now;
   const top=ledger.getBoundingClientRect().top,h=innerHeight;
   const reduced=mq.matches;

   // rows rise into place as they approach the reading line
   rows.forEach((row,i)=>{
    const t=reduced?1:Math.max(0,Math.min(1,(h*.9-(top+row.offsetTop))/(h*.34)));
    row.style.setProperty('--work-reveal',t);row.classList.add('work-arrived');
   });

   if(!geo)measure();
   const len=geo[geo.length-1].y-geo[0].y;
   // where the line should have reached: the reading line sits at 62% of the viewport
   const read=h*.62-top;
   const started=reduced||read>=geo[0].y;
   const target=reduced?len:Math.max(0,Math.min(len,read-geo[0].y));
   const d=target-cur;
   cur=(reduced||Math.abs(d)<.4)?target:cur+d*(1-Math.exp(-dt/150));

   line.style.setProperty('--p',len?cur/len:1);
   line.classList.toggle('is-on',started&&!reduced);
   line.classList.toggle('is-done',cur>=len-.5);
   // a pin lights when the head actually reaches it
   rows.forEach((row,i)=>row.classList.toggle('work-lit',started&&geo[i].y-geo[0].y<=cur+.5));
   el.style.setProperty('--timeline-progress',len?Math.max(0,Math.min(1,cur/len)):0);

   if(!reduced&&Math.abs(target-cur)>.4)raf=requestAnimationFrame(tick);else last=0;
  };
  const schedule=()=>{if(!raf)raf=requestAnimationFrame(tick)};
  const remeasure=()=>{geo=null;schedule()};
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',remeasure);
  mq.addEventListener('change',remeasure);
  const ro=new ResizeObserver(remeasure);ro.observe(ledger);
  schedule();
  return()=>{removeEventListener('scroll',schedule);removeEventListener('resize',remeasure);mq.removeEventListener('change',remeasure);ro.disconnect();cancelAnimationFrame(raf)};
 },[]);
 return <section id="experience" className="work-experience" ref={host}>
  <div className="work-heading"><h2>Work, over<br/><em>time.</em></h2><p>AI systems, product development<br/>and the testing behind them.</p></div>
  <div className="work-ledger">
   <span className="work-line" aria-hidden="true"><i className="work-line-fill"/><i className="work-line-head"/></span>
   {roles.map((r,i)=><article key={r.company} className={'work-row '+(opened===i?'work-expanded':'')}>
    <span className="work-pin" aria-hidden="true"/>
    <button className="work-trigger" onClick={()=>setOpened(opened===i?-1:i)} aria-expanded={opened===i} aria-controls={'role-detail-'+i}>
     <span className="work-symbol"><WorkGlyph i={i}/></span>
     <span className="work-primary"><span className="work-company">{r.company}</span><strong>{r.role}</strong><span className="work-type">{r.type}</span></span>
     <span className="work-date">{r.date}</span>
     <span className="work-toggle" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg></span>
    </button>
    <div id={'role-detail-'+i} className="work-details" hidden={opened!==i}><ul>{r.bullets.map(x=><li key={x}>{x}</li>)}</ul><span className="work-source">From my resume</span></div>
   </article>)}
  </div>
 </section>
}
