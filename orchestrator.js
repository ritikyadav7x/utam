export class Orchestrator {
  constructor({call, configure, emit = () => {}, maxRounds = 4}) {
    this.call = call; this.configure = configure; this.emit = emit;
    this.maxRounds = maxRounds; this.agents = new Map(); this.running = false;
  }
  async ask(agent, message) {
    agent.status = "working"; this.emit({type:"status",agent:agent.name});
    const result = await this.call(agent, message);
    agent.conversation ??= []; agent.conversation.push({role:"user",content:message},{role:"assistant",content:result});

    return result;
  }
  route(from,to,text) {
    const message={from:from.name,to:to.name,text};
    to.inbox ??= []; to.inbox.push(message);
    this.emit({type:"chat",agent:from.name,to:to.name,text});
  }
  async run(ceo, objective) {
    if (this.running) throw new Error("A task is already running");
    this.running = true;
    try {
      const plan = JSON.parse(await this.ask(ceo, "Return only JSON with either directReply (string) for ordinary conversation or workers array (1-4 entries), each with name, systemPrompt, assignment and optional existingId. Reuse suitable existing agents. Existing agents: " + JSON.stringify([...this.agents.values()].map(({id,name,assignment})=>({id,name,assignment}))) + "\nObjective: " + objective));
      if (typeof plan.directReply === "string") return {status:"completed",deliverable:plan.directReply};
      if (!Array.isArray(plan.workers) || !plan.workers.length || plan.workers.length > 4) throw new Error("Invalid worker plan");
      const workers = [];
      for (const spec of plan.workers) {
        if (!["name","systemPrompt","assignment"].every(k => typeof spec[k] === "string" && spec[k].trim())) throw new Error("Invalid worker specification");
        const existing = this.agents.get(spec.existingId) || [...this.agents.values()].find(a=>a.name.toLowerCase()===spec.name.toLowerCase());
        if (existing) { existing.assignment=spec.assignment; if (!workers.includes(existing)) workers.push(existing); continue; }
        const agent = {status:"idle",id:crypto.randomUUID(), name:spec.name, systemPrompt:spec.systemPrompt, assignment:spec.assignment, history:[spec.systemPrompt], knowledge:""};
        this.emit({type:"credentials_required", agent:agent.name});
        const config = await this.configure(agent);
        if (!config) throw new Error("Worker configuration cancelled");
        Object.assign(agent, config); this.agents.set(agent.id, agent); workers.push(agent); this.emit({type:"status",agent:agent.name});
      }
      for(const worker of workers) this.route(ceo,worker,worker.assignment);
      let context = "";
      for (let round=0; round<this.maxRounds; round++) {
        for (const worker of workers) {
          const peers=[ceo,...workers.filter(a=>a!==worker)];
          const inbox=(worker.inbox||[]).splice(0);
          const raw=await this.ask(worker,JSON.stringify({objective,assignment:worker.assignment,knowledge:worker.knowledge,inbox,discussion:context,recipients:peers.map(a=>a.name),instruction:"Return only JSON {to: recipient name, text: natural conversational message}. Address a peer directly, answer their questions or send your contribution to CEO. Do not include system prompts."}));
          let reply;try{reply=JSON.parse(raw.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,"").replace(/\s*\x60\x60\x60$/,""));}catch{reply={to:ceo.name,text:raw};}
          const recipient=peers.find(a=>a.name===reply.to)||ceo;
          if(typeof reply.text!=="string")throw new Error("Invalid agent message");
          this.route(worker,recipient,reply.text);
          context += "\n"+worker.name+" to "+recipient.name+": "+reply.text;
        }
        const review = JSON.parse(await this.ask(ceo, "Review the work against the objective. Return only JSON: {approved:boolean, deliverable:string, feedback:string, revisions:[{id:string,systemPrompt:string,knowledge:string}]}. Worker IDs: " + JSON.stringify(workers.map(({id,name})=>({id,name}))) + "\nObjective: "+objective+"\nDiscussion: "+context));
        if (review.approved === true && typeof review.deliverable === "string" && review.deliverable.trim()) return {status:"completed",deliverable:review.deliverable};
        for (const revision of Array.isArray(review.revisions)?review.revisions:[]) {
          const agent = this.agents.get(revision.id);
          if (!workers.includes(agent)) continue;
          if (typeof revision.systemPrompt === "string" && revision.systemPrompt.trim()) {agent.systemPrompt=revision.systemPrompt;agent.history.push(revision.systemPrompt);}
          if (typeof revision.knowledge === "string") agent.knowledge=revision.knowledge;
        }
        for(const worker of workers) if(review.feedback) this.route(ceo,worker,String(review.feedback));
        context += "\nCEO feedback: "+String(review.feedback ?? "");
      }
      return {status:"incomplete",deliverable:context};
    } finally {this.running=false; for (const agent of this.agents.values()) agent.status="idle"; this.emit({type:"status",agent:"CEO"});}
  }
}
