import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { execSync } from "child_process";
import { z } from "zod";

const server = new McpServer({
  name: "claude-mcp",
  version: "1.0.0",
});

// Helper function to execute Claude command
async function callClaude(
  prompt: string,
  options?: {
    model?: string;
    systemPrompt?: string;
    appendSystemPrompt?: string;
    outputFormat?: "text" | "json";
    fallbackModel?: string;
    continue?: boolean;
  }
): Promise<{ result: string; success: boolean }> {
  try {
    let command = `claude -p "${prompt.replace(/"/g, '\\"')}"`;

    if (options?.continue) {
      command = `claude -c -p "${prompt.replace(/"/g, '\\"')}"`;
    }

    if (options?.model) {
      command += ` --model ${options.model}`;
    }

    if (options?.systemPrompt) {
      command += ` --system-prompt "${options.systemPrompt.replace(
        /"/g,
        '\\"'
      )}"`;
    }

    if (options?.appendSystemPrompt) {
      command += ` --append-system-prompt "${options.appendSystemPrompt.replace(
        /"/g,
        '\\"'
      )}"`;
    }

    if (options?.outputFormat === "json") {
      command += ` --output-format json`;
    }

    if (options?.fallbackModel) {
      command += ` --fallback-model ${options.fallbackModel}`;
    }

    const result = execSync(command, {
      encoding: "utf-8",
      maxBuffer: 10 * 1024 * 1024, // 10MB
    });

    return {
      result: result.trim(),
      success: true,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    return {
      result: `Error: ${errorMessage}`,
      success: false,
    };
  }
}

// Universal tool for calling Claude with optional model
server.registerTool(
  "claude_call",
  {
    title: "Call Claude",
    description:
      "Calls Claude via CLI command claude -p with optional model selection",
    inputSchema: {
      prompt: z.string(),
      model: z.string().optional(),
    },
    outputSchema: {
      result: z.string(),
      success: z.boolean(),
    },
  },
  async ({ prompt, model }: { prompt: string; model?: string }) => {
    const output = await callClaude(prompt, { model });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(output, null, 2),
        },
      ],
      structuredContent: output,
      isError: !output.success,
    };
  }
);

// Tool for Claude Sonnet
server.registerTool(
  "claude_sonnet",
  {
    title: "Call Claude Sonnet",
    description: "Calls Claude Sonnet via CLI command claude -p",
    inputSchema: {
      prompt: z.string(),
    },
    outputSchema: {
      result: z.string(),
      success: z.boolean(),
    },
  },
  async ({ prompt }: { prompt: string }) => {
    const output = await callClaude(prompt, { model: "sonnet" });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(output, null, 2),
        },
      ],
      structuredContent: output,
      isError: !output.success,
    };
  }
);

// Tool for Claude Opus
server.registerTool(
  "claude_opus",
  {
    title: "Call Claude Opus",
    description: "Calls Claude Opus via CLI command claude -p",
    inputSchema: {
      prompt: z.string(),
    },
    outputSchema: {
      result: z.string(),
      success: z.boolean(),
    },
  },
  async ({ prompt }: { prompt: string }) => {
    const output = await callClaude(prompt, { model: "opus" });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(output, null, 2),
        },
      ],
      structuredContent: output,
      isError: !output.success,
    };
  }
);

// Tool for Claude Haiku
server.registerTool(
  "claude_haiku",
  {
    title: "Call Claude Haiku",
    description: "Calls Claude Haiku via CLI command claude -p",
    inputSchema: {
      prompt: z.string(),
    },
    outputSchema: {
      result: z.string(),
      success: z.boolean(),
    },
  },
  async ({ prompt }: { prompt: string }) => {
    const output = await callClaude(prompt, { model: "haiku" });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(output, null, 2),
        },
      ],
      structuredContent: output,
      isError: !output.success,
    };
  }
);

// Tool for getting response in JSON format
server.registerTool(
  "claude_json",
  {
    title: "Call Claude (JSON)",
    description:
      "Calls Claude and returns response in JSON format for easy parsing",
    inputSchema: {
      prompt: z.string(),
      model: z.string().optional(),
    },
    outputSchema: {
      result: z.union([z.string(), z.record(z.any())]),
      success: z.boolean(),
    },
  },
  async ({ prompt, model }: { prompt: string; model?: string }) => {
    const output = await callClaude(prompt, {
      model,
      outputFormat: "json",
    });

    let parsedResult: any = output.result;
    if (output.success) {
      try {
        parsedResult = JSON.parse(output.result);
      } catch {
        // If not JSON, keep as string
      }
    }

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ ...output, result: parsedResult }, null, 2),
        },
      ],
      structuredContent: {
        ...output,
        result: parsedResult,
      },
      isError: !output.success,
    };
  }
);

// Tool for requests with system prompt
server.registerTool(
  "claude_with_system_prompt",
  {
    title: "Call Claude with System Prompt",
    description: "Calls Claude with system prompt to specialize model behavior",
    inputSchema: {
      prompt: z.string(),
      systemPrompt: z.string(),
      model: z.string().optional(),
    },
    outputSchema: {
      result: z.string(),
      success: z.boolean(),
    },
  },
  async ({
    prompt,
    systemPrompt,
    model,
  }: {
    prompt: string;
    systemPrompt: string;
    model?: string;
  }) => {
    const output = await callClaude(prompt, {
      model,
      systemPrompt,
    });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(output, null, 2),
        },
      ],
      structuredContent: output,
      isError: !output.success,
    };
  }
);

// Tool for comparing responses from different models
server.registerTool(
  "claude_compare_models",
  {
    title: "Compare Claude Models",
    description:
      "Compares responses from multiple Claude models on the same prompt",
    inputSchema: {
      prompt: z.string(),
      models: z.array(z.enum(["sonnet", "opus", "haiku"])),
    },
    outputSchema: {
      results: z.record(z.object({ result: z.string(), success: z.boolean() })),
      success: z.boolean(),
    },
  },
  async ({
    prompt,
    models,
  }: {
    prompt: string;
    models: ("sonnet" | "opus" | "haiku")[];
  }) => {
    const results: Record<string, { result: string; success: boolean }> = {};

    for (const model of models) {
      const output = await callClaude(prompt, { model });
      results[model] = output;
    }

    const allSuccess = Object.values(results).every((r) => r.success);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ results, success: allSuccess }, null, 2),
        },
      ],
      structuredContent: {
        results,
        success: allSuccess,
      },
      isError: !allSuccess,
    };
  }
);

// Tool for batch processing multiple prompts
server.registerTool(
  "claude_batch",
  {
    title: "Batch Process Claude",
    description:
      "Processes multiple prompts sequentially and returns all responses",
    inputSchema: {
      prompts: z.array(z.string()),
      model: z.string().optional(),
    },
    outputSchema: {
      results: z.array(
        z.object({
          prompt: z.string(),
          result: z.string(),
          success: z.boolean(),
        })
      ),
      success: z.boolean(),
    },
  },
  async ({ prompts, model }: { prompts: string[]; model?: string }) => {
    const results: Array<{
      prompt: string;
      result: string;
      success: boolean;
    }> = [];

    for (const prompt of prompts) {
      const output = await callClaude(prompt, { model });
      results.push({
        prompt,
        result: output.result,
        success: output.success,
      });
    }

    const allSuccess = results.every((r) => r.success);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ results, success: allSuccess }, null, 2),
        },
      ],
      structuredContent: {
        results,
        success: allSuccess,
      },
      isError: !allSuccess,
    };
  }
);

// Tool for continuing the most recent conversation
server.registerTool(
  "claude_continue",
  {
    title: "Continue Claude Conversation",
    description:
      "Continues the most recent Claude conversation with a new message",
    inputSchema: {
      prompt: z.string(),
      model: z.string().optional(),
    },
    outputSchema: {
      result: z.string(),
      success: z.boolean(),
    },
  },
  async ({ prompt, model }: { prompt: string; model?: string }) => {
    const output = await callClaude(prompt, { model, continue: true });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(output, null, 2),
        },
      ],
      structuredContent: output,
      isError: !output.success,
    };
  }
);

// Tool for calling Claude with fallback model
server.registerTool(
  "claude_with_fallback",
  {
    title: "Call Claude with Fallback",
    description:
      "Calls Claude with a fallback model that activates when the primary model is overloaded",
    inputSchema: {
      prompt: z.string(),
      model: z.string(),
      fallbackModel: z.string(),
    },
    outputSchema: {
      result: z.string(),
      success: z.boolean(),
    },
  },
  async ({
    prompt,
    model,
    fallbackModel,
  }: {
    prompt: string;
    model: string;
    fallbackModel: string;
  }) => {
    const output = await callClaude(prompt, {
      model,
      fallbackModel,
    });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(output, null, 2),
        },
      ],
      structuredContent: output,
      isError: !output.success,
    };
  }
);

// Tool for appending to system prompt
server.registerTool(
  "claude_append_system_prompt",
  {
    title: "Call Claude with Appended System Prompt",
    description:
      "Calls Claude and appends additional context to the default system prompt",
    inputSchema: {
      prompt: z.string(),
      appendSystemPrompt: z.string(),
      model: z.string().optional(),
    },
    outputSchema: {
      result: z.string(),
      success: z.boolean(),
    },
  },
  async ({
    prompt,
    appendSystemPrompt,
    model,
  }: {
    prompt: string;
    appendSystemPrompt: string;
    model?: string;
  }) => {
    const output = await callClaude(prompt, {
      model,
      appendSystemPrompt,
    });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(output, null, 2),
        },
      ],
      structuredContent: output,
      isError: !output.success,
    };
  }
);

// Connect transport for standard input/output
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Claude MCP server started");
}

main().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
