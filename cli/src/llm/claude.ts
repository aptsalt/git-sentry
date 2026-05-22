interface ClaudeMessage {
  role: "user" | "assistant";
  content: string;
}

interface ClaudeResponse {
  content: Array<{ type: string; text: string }>;
  usage: { input_tokens: number; output_tokens: number };
}

export class ClaudeClient {
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model = "claude-sonnet-4-20250514") {
    this.apiKey = apiKey;
    this.model = model;
  }

  async generate(prompt: string, systemPrompt?: string): Promise<string> {
    const messages: ClaudeMessage[] = [{ role: "user", content: prompt }];

    const body: Record<string, unknown> = {
      model: this.model,
      max_tokens: 4096,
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
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      throw new Error(`Claude API error: ${res.status} ${res.statusText}`);
    }

    const data = (await res.json()) as ClaudeResponse;
    return data.content[0]?.text ?? "";
  }
}
