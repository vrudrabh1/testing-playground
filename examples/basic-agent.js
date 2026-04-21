import Anthropic from "@anthropic-ai/sdk";
import { chromium } from "playwright";

const client = new Anthropic();

// Skills — discrete browser actions the agent can call
const skills = {
  navigate: async (page, { url }) => {
    await page.goto(url);
    return `Navigated to ${url}`;
  },
  getTitle: async (page) => {
    return await page.title();
  },
  getText: async (page, { selector }) => {
    return await page.locator(selector).innerText();
  },
  click: async (page, { selector }) => {
    await page.locator(selector).click();
    return `Clicked ${selector}`;
  },
  screenshot: async (page, { path }) => {
    await page.screenshot({ path });
    return `Screenshot saved to ${path}`;
  },
};

// Tool definitions for Claude
const tools = [
  {
    name: "navigate",
    description: "Navigate the browser to a URL",
    input_schema: {
      type: "object",
      properties: { url: { type: "string", description: "The URL to visit" } },
      required: ["url"],
    },
  },
  {
    name: "getTitle",
    description: "Get the current page title",
    input_schema: { type: "object", properties: {} },
  },
  {
    name: "getText",
    description: "Get text content of an element",
    input_schema: {
      type: "object",
      properties: {
        selector: { type: "string", description: "CSS selector" },
      },
      required: ["selector"],
    },
  },
  {
    name: "click",
    description: "Click an element on the page",
    input_schema: {
      type: "object",
      properties: {
        selector: { type: "string", description: "CSS selector" },
      },
      required: ["selector"],
    },
  },
  {
    name: "screenshot",
    description: "Take a screenshot",
    input_schema: {
      type: "object",
      properties: { path: { type: "string", description: "File path to save screenshot" } },
      required: ["path"],
    },
  },
];

async function runAgent(goal) {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  console.log(`\nGoal: ${goal}\n`);

  const messages = [{ role: "user", content: goal }];

  while (true) {
    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      tools,
      messages,
    });

    messages.push({ role: "assistant", content: response.content });

    if (response.stop_reason === "end_turn") {
      const text = response.content.find((b) => b.type === "text");
      console.log("Agent done:", text?.text);
      break;
    }

    if (response.stop_reason === "tool_use") {
      const toolResults = [];

      for (const block of response.content) {
        if (block.type !== "tool_use") continue;

        console.log(`  -> ${block.name}(${JSON.stringify(block.input)})`);
        const skill = skills[block.name];
        const result = skill ? await skill(page, block.input) : "Unknown skill";
        console.log(`     ${result}`);

        toolResults.push({
          type: "tool_result",
          tool_use_id: block.id,
          content: String(result),
        });
      }

      messages.push({ role: "user", content: toolResults });
    }
  }

  await browser.close();
}

// Example: test that example.com loads correctly
runAgent("Go to https://example.com, get the page title, and take a screenshot saved to screenshot.png");
