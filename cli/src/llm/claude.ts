interface ClaudeMessage {
  role: "user" | "assistant";
  content: string;
}

interface ClaudeResponse {
  // Responses carry thinking blocks as well as text, so blocks are selected by type.
  content: Array<{ type: string; text?: string }>;
  stop_reason: string | null;
  usage: { input_tokens: number; output_tokens: number };
}

export class ClaudeClient {
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model = "claude-sonnet-5-6") {
    this.apiKey = apiKey;
    this.model = model;
  }

  async generate(prompt: string, systemPrompt?: string): Promise<string> {
    const messages: ClaudeMessage[] = [{ role: "user", content: prompt }];

    const body: Record<string, unknown> = {
      model: this.model,
      // Thinking counts toward max_tokens on current models, so leave room for it.
      max_tokens: 16000,
      output_config: { effort: "medium" },
      // On a safety-classifier decline, let the API re-run the request on its default fallback model.
      fallbacks: "default",
      messages,
    };

    if (systemPrompt) {
      body.system = systemPrompt;
    }

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-beta": "server-side-fallback-2026-07-01",
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`Claude API error: ${res.status} ${res.statusText}`);
    }

    const data = (await res.json()) as ClaudeResponse;
    if (data.stop_reason === "refusal") {
      throw new Error("Claude declined this request (stop_reason: refusal)");
    }
    return data.content
      .filter((block) => block.type === "text")
      .map((block) => block.text ?? "")
      .join("");
  }
}
