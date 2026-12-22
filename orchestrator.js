export class Orchestrator {
  constructor({call, configure, emit = () => {}, maxRounds = 4}) {
    this.call = call; this.configure = configure; this.emit = emit;
    this.maxRounds = maxRounds; this.agents = new Map(); this.running = false;
  }
  async ask(agent, message) {
    const result = await this.call(agent, message);
    this.emit({type:"message", agent:agent.name, text:result});
    return result;
  }
  async run(ceo, objective) {
    if (this.running) throw new Error("A task is already running");
    this.running = true;
    try {
      const plan = JSON.parse(await this.ask(ceo, "Return only JSON with workers array (1-4 entries), each with name, systemPrompt, assignment. Objective: " + objective));
      if (!Array.isArray(plan.workers) || !plan.workers.length || plan.workers.length > 4) throw new Error("Invalid worker plan");
      const workers = [];
      for (const spec of plan.workers) {
        if (!["name","systemPrompt","assignment"].every(k => typeof spec[k] === "string" && spec[k].trim())) throw new Error("Invalid worker specification");
        const agent = {id:crypto.randomUUID(), name:spec.name, systemPrompt:spec.systemPrompt, assignment:spec.assignment, history:[spec.systemPrompt], knowledge:""};
        this.emit({type:"credentials_required", agent:agent.name});
        const config = await this.configure(agent);
        if (!config) throw new Error("Worker configuration cancelled");
        Object.assign(agent, config); this.agents.set(agent.id, agent); workers.push(agent);
      }
      let context = "";
      for (let round=0; round<this.maxRounds; round++) {
        for (const worker of workers) {
          const result = await this.ask(worker, JSON.stringify({objective, assignment:worker.assignment, knowledge:worker.knowledge, discussion:context}));
          context += "\n" + worker.name + ": " + result;
        }
        const review = JSON.parse(await this.ask(ceo, "Review the work against the objective. Return only JSON: {approved:boolean, deliverable:string, feedback:string, revisions:[{id:string,systemPrompt:string,knowledge:string}]}. Worker IDs: " + JSON.stringify(workers.map(({id,name})=>({id,name}))) + "\nObjective: "+objective+"\nDiscussion: "+context));
        if (review.approved === true && typeof review.deliverable === "string" && review.deliverable.trim()) return {status:"completed",deliverable:review.deliverable};
        for (const revision of Array.isArray(review.revisions)?review.revisions:[]) {
          const agent = this.agents.get(revision.id);
          if (!workers.includes(agent)) continue;
          if (typeof revision.systemPrompt === "string" && revision.systemPrompt.trim()) {agent.systemPrompt=revision.systemPrompt;agent.history.push(revision.systemPrompt);}
          if (typeof revision.knowledge === "string") agent.knowledge=revision.knowledge;
        }
        context += "\nCEO feedback: "+String(review.feedback ?? "");
      }
      return {status:"incomplete",deliverable:context};
    } finally {this.running=false;}
  }
}
