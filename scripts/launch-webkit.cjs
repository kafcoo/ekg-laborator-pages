const { webkit } = require("playwright");

function launchWebKit(options) {
  if (process.platform === "darwin" && process.env.CODEX_SANDBOX === "seatbelt") {
    throw new Error(
      "WebKit was blocked before launch. In Codex, approve this command outside the sandbox (require_escalated), or run it in macOS Terminal."
    );
  }
  return webkit.launch({ headless: true, timeout: 10000, ...options });
}

module.exports = { launchWebKit };
