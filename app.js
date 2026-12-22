const {Orchestrator} = await import("./orchestrator.js");
const {callDeepSeek} = await import("./deepseek.js");
const form = document.querySelector("#prompt-form");
const input = document.querySelector("#prompt");
const activity = document.querySelector("#activity-list");
const task = document.querySelector("#task-content");
const panel = document.querySelector(".agent-details");
const ceo = {name:"CEO",systemPrompt:"You manage specialist agents. Follow requested JSON schemas exactly. Delegate, review and improve their work.",model:"deepseek-chat"};
function field(label,type,value="") {
  const wrapper=document.createElement("label"); wrapper.textContent=label;
  const element=document.createElement("input"); element.type=type; element.value=value; element.required=true; element.autocomplete="off";
  wrapper.append(element); return {wrapper,element};
}
const key=field("CEO DeepSeek API key","password");
const model=field("CEO model","text",ceo.model);
panel.replaceChildren(key.wrapper,model.wrapper);
function log(name,message) {
  const entry=document.createElement("article"); entry.className="activity-entry";
  const header=document.createElement("div");header.style.cssText="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px";
  const sender=document.createElement("strong");sender.textContent=name;sender.style.color="#7356e8";
  const time=document.createElement("small");time.textContent=new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});time.style.color="#777782";
  header.append(sender,time);entry.append(header);
  const body=document.createElement("div");body.style.cssText="background:#f7f7fa;border-radius:10px;padding:12px;white-space:pre-wrap;overflow-wrap:anywhere";
  let parsed;try{parsed=JSON.parse(message.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,"").replace(/\s*\x60\x60\x60$/,""));}catch{}
  if(parsed && typeof parsed==="object" && !Array.isArray(parsed)){
    const lines=[];
    if(typeof parsed.directReply==="string")lines.push(parsed.directReply);
    if(Array.isArray(parsed.workers))for(const worker of parsed.workers)lines.push("Assigning "+worker.name+" — "+worker.assignment);
    if(typeof parsed.approved==="boolean")lines.push(parsed.approved?"Work approved.":"Further revision requested.");
    if(parsed.feedback)lines.push(parsed.feedback);
    if(parsed.deliverable)lines.push(parsed.deliverable);
    if(Array.isArray(parsed.revisions))for(const revision of parsed.revisions)lines.push("Updating agent instructions.");
    body.textContent=lines.length?lines.join("\n\n"):"Structured response received.";
    const details=document.createElement("details");const summary=document.createElement("summary");summary.textContent="Technical details";const raw=document.createElement("pre");raw.style.cssText="white-space:pre-wrap;overflow-wrap:anywhere";raw.textContent=JSON.stringify(parsed,null,2);details.append(summary,raw);entry.append(body,details);
  }else{body.textContent=message;entry.append(body);}
  activity.querySelector(".activity-empty")?.remove();activity.append(entry);entry.scrollIntoView({block:"nearest"});
}
function configure(agent) {
  return new Promise(resolve=>{
    const box=document.createElement("form");
    const title=document.createElement("h3");title.textContent=agent.name;
    const description=document.createElement("p");description.textContent=agent.systemPrompt;
    const k=field("DeepSeek API key","password");
    const m=field("Model","text","deepseek-chat");
    const button=document.createElement("button");button.type="submit";button.textContent="Activate";
    const cancel=document.createElement("button");cancel.type="button";cancel.textContent="Cancel";
    box.append(title,description,k.wrapper,m.wrapper,button,cancel);panel.append(box);
    box.addEventListener("submit",e=>{e.preventDefault();const config={apiKey:k.element.value,model:m.element.value};k.element.value="";box.remove();resolve(config);});
    cancel.onclick=()=>{box.remove();resolve(null);};
  });
}
const roster=document.createElement("section"); panel.append(roster);
function renderRoster(){
  roster.replaceChildren();
  const heading=document.createElement("h3");heading.textContent="Agent team";roster.append(heading);
  for(const agent of engine.agents.values()){
    const card=document.createElement("details");card.className="work-card";
    const title=document.createElement("summary");title.textContent=agent.name+" · "+agent.status;
    const info=document.createElement("p");info.textContent=agent.model+" — "+agent.assignment;
    const prompt=document.createElement("p");prompt.textContent=agent.systemPrompt;
    card.append(title,info,prompt);roster.append(card);
  }
}
const engine=new Orchestrator({call:callDeepSeek,configure,emit:event=>{renderRoster();if(event.type!=="status")log(event.agent,event.text || "Awaiting API key");}});
renderRoster();
document.querySelector(".welcome h1").textContent="CEO workspace";
document.querySelector(".welcome-copy").textContent="Assign an objective to your CEO and activate the proposed DeepSeek agents.";
document.querySelector(".preview-disclaimer").textContent="Keys remain in memory for this session. Requests go directly to DeepSeek; browser access must be supported.";
document.querySelector(".agent-status span:last-child").textContent="Configure CEO";
document.querySelector(".device-preview").textContent="Raspberry Pi integration is not enabled.";
form.addEventListener("submit",async e=>{
  e.preventDefault();
  if(engine.running)return;
  if(!key.element.value.trim()||!model.element.value.trim()){key.element.focus();return;}
  const objective=input.value.trim();if(!objective)return;
  ceo.apiKey=key.element.value;ceo.model=model.element.value;
  const button=form.querySelector("button[type=submit]");button.disabled=true;
  task.textContent="Running: "+objective;
  try{const result=await engine.run(ceo,objective);task.textContent=result.status+": "+result.deliverable;}
  catch(error){task.textContent="Stopped: "+error.message;}
  finally{button.disabled=false;delete ceo.apiKey;}
});
document.querySelector("#clear-activity").addEventListener("click",()=>activity.replaceChildren());
