/* Studio assistant: chat bubble. Off unless CFG.aiEndpoint is set in js/config.js. */
(function(){
"use strict";
if(typeof CFG==="undefined"||!CFG.aiEndpoint)return;
var D=document,MAX=400,CAP=30;
var track=function(n){try{if(window.umami)window.umami.track(n)}catch(e){}};
var pv=D.getElementById("pv-ai");if(pv)pv.hidden=false;
var wa=CFG.whatsapp?"https://wa.me/"+String(CFG.whatsapp).replace(/\D/g,""):"";
var MAIL="marcusweddingstudio@gmail.com";
var ok=/^(contact|pricing|terms|privacy|portfolio|how-to-prep-wedding-footage-for-an-editor)\.html$/;
var el=function(t,c,x){var n=D.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
var ic='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 5.5h16v10H12l-4.5 4v-4H4z"/><path d="M8.5 10.5h7"/></svg>';
var fab=el("button","ai-fab no-pop");fab.type="button";fab.setAttribute("aria-label","Ask the studio assistant");fab.setAttribute("aria-haspopup","dialog");fab.innerHTML=ic+'<span>Ask</span>';
var panel=el("section","ai-panel");panel.setAttribute("role","dialog");panel.setAttribute("aria-label","Studio assistant");panel.hidden=true;
var head=el("header","ai-head"),ht=el("div","ai-ht");ht.appendChild(el("strong","","Studio assistant"));ht.appendChild(el("small","","AI · answers from this website"));
var cl=el("button","ai-x","×");cl.type="button";cl.setAttribute("aria-label","Close assistant");head.appendChild(ht);head.appendChild(cl);
var log=el("div","ai-log");log.setAttribute("role","log");log.setAttribute("aria-live","polite");
var chips=el("div","ai-chips");
var form=el("form","ai-form");form.setAttribute("autocomplete","off");
var inp=el("input","ai-in");inp.type="text";inp.maxLength=MAX;inp.placeholder="pricing, turnaround…";inp.setAttribute("aria-label","Your question");
var go=el("button","ai-go","send ↵");go.type="submit";
form.appendChild(inp);form.appendChild(go);
var note=el("p","ai-note","AI assistant. Answers come from this website and can be wrong. For an exact price or deadline, send your brief.");
panel.appendChild(head);panel.appendChild(log);panel.appendChild(form);panel.appendChild(note);
var hist=[],busy=false,last=0,asked=0,started=false;
var bubble=function(who,text){var b=el("div","ai-m ai-"+who,text);log.appendChild(b);log.scrollTop=log.scrollHeight;return b};
var addLinks=function(links){if(!links||!links.length)return;var r=el("div","ai-links");
 links.forEach(function(l){var h=null,t=l.label;
  if(l.key==="whatsapp"){if(!wa)return;h=wa}
  else if(l.key==="email"){h="mailto:"+MAIL}
  else if(typeof l.href==="string"&&ok.test(l.href))h=l.href;
  if(!h)return;var a=el("a","ai-a",String(t).slice(0,40));a.href=h;if(/^https?:/.test(h)){a.target="_blank";a.rel="noopener"}r.appendChild(a)});
 if(r.childNodes.length){log.appendChild(r);log.scrollTop=log.scrollHeight}};
var start=function(){if(started)return;started=true;
 panel.classList.add("ai-fresh");log.appendChild(el("h2","ai-prompt","what do you want to ask?"));log.appendChild(chips);
 ["How much is a highlight film?","How long does it take?","How do revisions work?","Can I try a test edit?"].forEach(function(q){var c=el("button","ai-chip",q);c.type="button";c.onclick=function(){send(q)};chips.appendChild(c)})};
var fallback=function(){bubble("bot","Sorry, I couldn't reach the assistant. You can send your brief or email "+MAIL+".");addLinks([{key:"brief",label:"Send your brief",href:"contact.html"},{key:"email",label:"Email us"}])};
var send=function(q){q=String(q||"").trim().slice(0,MAX);if(!q||busy)return;
 var now=Date.now();if(now-last<700)return;last=now;
 if(asked>=CAP){bubble("bot","That's a lot of questions for one visit. Please send your brief or email "+MAIL+" and we'll reply within a day.");addLinks([{key:"brief",label:"Send your brief",href:"contact.html"}]);return}
 asked++;chips.hidden=true;panel.classList.remove("ai-fresh");var pr=log.querySelector(".ai-prompt");if(pr)pr.remove();bubble("user",q);hist.push({role:"user",content:q});inp.value="";busy=true;go.disabled=true;
 var wait=bubble("bot","Typing…");wait.classList.add("ai-wait");
 var ac=new AbortController(),to=setTimeout(function(){ac.abort()},25000);
 fetch(CFG.aiEndpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:hist.slice(-7)}),signal:ac.signal})
 .then(function(r){return r.json().then(function(j){return {s:r.status,j:j}})})
 .then(function(o){wait.remove();var j=o.j||{};if(typeof j.reply!=="string"||!j.reply){fallback();return}
  bubble("bot",j.reply);hist.push({role:"assistant",content:j.reply});addLinks(j.links);track("AI Chat Answer")})
 .catch(function(){wait.remove();fallback()})
 .then(function(){clearTimeout(to);busy=false;go.disabled=false;inp.focus()})};
var open=function(){panel.hidden=false;fab.hidden=true;start();D.documentElement.classList.add("ai-open");setTimeout(function(){inp.focus()},30);track("AI Chat Open")};
var sbAsk=null;
var close=function(){panel.hidden=true;fab.hidden=false;D.documentElement.classList.remove("ai-open");(sbAsk&&sbAsk.offsetParent?sbAsk:fab).focus()};
fab.onclick=open;cl.onclick=close;
form.addEventListener("submit",function(e){e.preventDefault();send(inp.value)});
D.addEventListener("keydown",function(e){if(e.key==="Escape"&&!panel.hidden)close()});
var mount=function(){D.body.appendChild(fab);D.body.appendChild(panel);
 var so=D.getElementById("sbOpen");
 if(so){sbAsk=el("button","sb-i sb-search sb-ask");sbAsk.type="button";sbAsk.setAttribute("aria-haspopup","dialog");sbAsk.setAttribute("aria-label","Ask the studio assistant");sbAsk.setAttribute("data-tip","Ask the assistant");sbAsk.innerHTML='<span class="sb-ic">'+ic+'</span><span class="sb-tx">Ask the assistant</span>';sbAsk.onclick=open;so.insertAdjacentElement("afterend",sbAsk);D.documentElement.classList.add("ai-sb")}};
if(D.readyState==="loading")D.addEventListener("DOMContentLoaded",mount);else mount();
})();
