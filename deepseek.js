// Credentials are supplied by the user at runtime, never persisted.
export async function callDeepSeek(agent, message) {
  if (!agent.apiKey || !agent.model) throw new Error("DeepSeek API key and model required");
  const response = await fetch("https://api.deepseek.com/chat/completions", {
    method: "POST",
    headers: {"Content-Type":"application/json", Authorization:"Bearer "+agent.apiKey},
    body: JSON.stringify({model:agent.model, messages:[
      {role:"system",content:agent.systemPrompt || "You are a helpful agent."},
      {role:"user",content:message}
    ], stream:false}),
    signal: AbortSignal.timeout(120000)
  });
  if (!response.ok) throw new Error("DeepSeek request failed (HTTP "+response.status+")");
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new Error("DeepSeek returned no text");
  return content;
}
