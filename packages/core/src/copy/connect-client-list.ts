// The assistants "Conecta tu asistente" covers, and the one line that adds the server to those
// that have one (Platform STEP 7 §4). No language here: names and commands are written as each
// product shows them, so browser code can take this without any word table.

export type ConnectClient = "claude" | "claude-code" | "chatgpt" | "gemini-cli";

export const CONNECT_CLIENTS: readonly ConnectClient[] = [
  "claude",
  "claude-code",
  "chatgpt",
  "gemini-cli",
];

export const CLIENT_NAMES: Record<ConnectClient, string> = {
  claude: "Claude",
  "claude-code": "Claude Code",
  chatgpt: "ChatGPT",
  "gemini-cli": "Gemini CLI",
};

/** The one line that adds the server, for the clients that have one. {address} is the server's. */
export const CLIENT_COMMANDS: Partial<Record<ConnectClient, string>> = {
  "claude-code": "claude mcp add --transport http --scope user learning-routes {address}",
  "gemini-cli": "gemini mcp add --transport http learning-routes {address}",
};
