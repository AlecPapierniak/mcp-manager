export interface McpServerConfig {
  command?: string;
  args?: string[];
  env?: Record<string, string>;
  type?: "http" | "stdio";
  url?: string;
}

export interface ProjectConfig {
  allowedTools?: string[];
  mcpContextUris?: string[];
  mcpServers?: Record<string, McpServerConfig>;
  enabledMcpjsonServers?: string[];
  disabledMcpjsonServers?: string[];
  hasTrustDialogAccepted?: boolean;
  ignorePatterns?: string[];
  projectOnboardingSeenCount?: number;
  hasClaudeMdExternalIncludesApproved?: boolean;
  hasClaudeMdExternalIncludesWarningShown?: boolean;
  exampleFiles?: string[];
  exampleFilesGeneratedAt?: number;
  lastTotalWebSearchRequests?: number;
  hasCompletedProjectOnboarding?: boolean;
  disabledMcpServers?: string[];
  enabledMcpServers?: string[];
  lastCost?: number;
  lastAPIDuration?: number;
  lastAPIDurationWithoutRetries?: number;
  lastToolDuration?: number;
  lastDuration?: number;
  lastLinesAdded?: number;
  lastLinesRemoved?: number;
  lastTotalInputTokens?: number;
  lastTotalOutputTokens?: number;
  lastTotalCacheCreationInputTokens?: number;
  lastTotalCacheReadInputTokens?: number;
  lastModelUsage?: Record<string, unknown>;
  lastSessionId?: string;
  reactVulnerabilityCache?: Record<string, unknown>;
}

export interface ClaudeConfig {
  projects?: Record<string, ProjectConfig>;
  [key: string]: unknown;
}

export interface McpServerWithProjects {
  name: string;
  config: McpServerConfig;
  projects: string[];
  projectCount: number;
}
