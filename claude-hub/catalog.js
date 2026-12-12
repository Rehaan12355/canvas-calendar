// The list of things people can add to Claude.
// To add a new one, copy an entry and change the fields.
//
// type:  "plugin" | "skill" | "mcp"
// where: "claude"   -> paste inside Claude Code (slash commands)
//        "terminal" -> paste into your normal terminal
// steps: the commands to run, in order.

const CATALOG = [
  // ---------- Plugins ----------
  {
    name: "Commit Commands",
    type: "plugin",
    author: "Anthropic",
    description: "Adds /commit and friends so Claude writes clean git commits for you.",
    where: "claude",
    steps: [
      "/plugin marketplace add anthropics/claude-code",
      "/plugin install commit-commands@claude-code-plugins",
    ],
    source: "https://github.com/anthropics/claude-code/tree/main/plugins",
  },
  {
    name: "Feature Dev",
    type: "plugin",
    author: "Anthropic",
    description: "A guided workflow for planning and building a new feature step by step.",
    where: "claude",
    steps: [
      "/plugin marketplace add anthropics/claude-code",
      "/plugin install feature-dev@claude-code-plugins",
    ],
    source: "https://github.com/anthropics/claude-code/tree/main/plugins",
  },
  {
    name: "PR Review Toolkit",
    type: "plugin",
    author: "Anthropic",
    description: "Review agents that check your pull requests for bugs, tests and style.",
    where: "claude",
    steps: [
      "/plugin marketplace add anthropics/claude-code",
      "/plugin install pr-review-toolkit@claude-code-plugins",
    ],
    source: "https://github.com/anthropics/claude-code/tree/main/plugins",
  },
  {
    name: "Frontend Design",
    type: "plugin",
    author: "Anthropic",
    description: "Helps Claude build web pages that look polished, not generic.",
    where: "claude",
    steps: [
      "/plugin marketplace add anthropics/claude-code",
      "/plugin install frontend-design@claude-code-plugins",
    ],
    source: "https://github.com/anthropics/claude-code/tree/main/plugins",
  },

  {
    name: "Code Review",
    type: "plugin",
    author: "Anthropic",
    description: "Run /code-review to get a careful second opinion on your changes before you merge.",
    where: "claude",
    steps: [
      "/plugin marketplace add anthropics/claude-code",
      "/plugin install code-review@claude-code-plugins",
    ],
    source: "https://github.com/anthropics/claude-code/tree/main/plugins",
  },
  {
    name: "Security Guidance",
    type: "plugin",
    author: "Anthropic",
    description: "Warns Claude about risky code patterns (like injection bugs) while it edits files.",
    where: "claude",
    steps: [
      "/plugin marketplace add anthropics/claude-code",
      "/plugin install security-guidance@claude-code-plugins",
    ],
    source: "https://github.com/anthropics/claude-code/tree/main/plugins",
  },

  // ---------- Skills ----------
  {
    name: "Document Skills",
    type: "skill",
    author: "Anthropic",
    description: "Lets Claude create and edit Word, Excel, PowerPoint and PDF files.",
    where: "claude",
    steps: [
      "/plugin marketplace add anthropics/skills",
      "/plugin install document-skills@anthropic-agent-skills",
    ],
    source: "https://github.com/anthropics/skills",
  },
  {
    name: "Example Skills",
    type: "skill",
    author: "Anthropic",
    description: "A bundle of sample skills: art, design, testing web apps, and more.",
    where: "claude",
    steps: [
      "/plugin marketplace add anthropics/skills",
      "/plugin install example-skills@anthropic-agent-skills",
    ],
    source: "https://github.com/anthropics/skills",
  },

  {
    name: "Claude API",
    type: "skill",
    author: "Anthropic",
    description: "Teaches Claude the latest Claude API and SDK details so it builds AI apps correctly.",
    where: "claude",
    steps: [
      "/plugin marketplace add anthropics/skills",
      "/plugin install claude-api@anthropic-agent-skills",
    ],
    source: "https://github.com/anthropics/skills",
  },

  // ---------- MCP servers (connect Claude to other apps) ----------
  {
    name: "Playwright",
    type: "mcp",
    author: "Microsoft",
    description: "Gives Claude a web browser it can click, type and take screenshots in.",
    where: "terminal",
    steps: ["claude mcp add playwright -- npx @playwright/mcp@latest"],
    source: "https://github.com/microsoft/playwright-mcp",
  },
  {
    name: "Notion",
    type: "mcp",
    author: "Notion",
    description: "Read and write your Notion pages and databases from Claude.",
    where: "terminal",
    steps: ["claude mcp add --transport http notion https://mcp.notion.com/mcp"],
    source: "https://developers.notion.com/docs/mcp",
  },
  {
    name: "Sentry",
    type: "mcp",
    author: "Sentry",
    description: "Let Claude look up errors and crashes from your Sentry projects.",
    where: "terminal",
    steps: ["claude mcp add --transport http sentry https://mcp.sentry.dev/mcp"],
    source: "https://docs.sentry.io/product/sentry-mcp/",
  },
  {
    name: "Linear",
    type: "mcp",
    author: "Linear",
    description: "Create and update Linear issues without leaving Claude.",
    where: "terminal",
    steps: ["claude mcp add --transport http linear https://mcp.linear.app/mcp"],
    source: "https://linear.app/docs/mcp",
  },
];
