'use client';
// "I build agents." Short intro, then suites as small chips. The Website Builder suite opens its five agents.
import {useState} from 'react';
import {AGENTS,GLYPHS} from './crew-engine';

const OTHERS=['Workflow','Manager','Health','Other'];
const Icon=({d,size=14})=><svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg>;

export default function CrewSection(){
 const [open,setOpen]=useState(false);
 const tool=id=>window.dispatchEvent(new CustomEvent('crew-open',{detail:id}));
 return <section id="crew" className="crew-section" aria-labelledby="crew-title">
  <div className="crew-intro">
   <h2 id="crew-title">I build <em>agents.</em></h2>
   <div className="crew-intro-copy">
    <p>I'm an AI/ML developer. I build agents that take over the busywork, for your personal life, your business or your whole company.</p>
    <a href="/contact" className="crew-connect">Let's connect <span aria-hidden="true">↗</span></a>
   </div>
  </div>

  <div className="suites">
   <span className="suites-label">Suites</span>
   <div className="suites-row">
    <button className={'suite-chip is-live'+(open?' is-open':'')} onClick={()=>setOpen(!open)} aria-expanded={open} aria-controls="suite-agents">
     <i className="suite-dot" aria-hidden="true"/>Website Builder Suite<small>5 agents</small>
     <svg className="suite-chev" viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>
    </button>
    {OTHERS.map(s=><a key={s} href="/contact" className="suite-chip" aria-label={s+' suite: get in touch'}>{s}</a>)}
    <a href="/contact" className="suite-chip suite-plus" aria-label="Ask for a new suite"><svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M6 2v8M2 6h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg></a>
   </div>
   <div id="suite-agents" className={'suite-drawer'+(open?' is-open':'')} aria-hidden={!open}>
    <div>
     <p className="suite-note">These five built this page from a blank white screen. Each one still works; pick one.</p>
     <ul className="agent-chips">
      {AGENTS.map(a=><li key={a.id}><button style={{'--c':a.color}} onClick={()=>tool(a.id)} tabIndex={open?0:-1} title={a.job}>
       <span className="agent-chip-face"><Icon d={GLYPHS[a.id]}/></span>{a.short}<small><b data-crew-count={a.id}>0</b></small>
      </button></li>)}
     </ul>
    </div>
   </div>
  </div>
 </section>;
}
