"use client";

import { useState, useMemo } from "react";
import type { ClaudeConfig, McpServerConfig, McpServerWithProjects } from "@/app/types";
import { Modal } from "./Modal";

interface McpServersViewProps {
  config: ClaudeConfig;
  onAddToAllProjects: (serverName: string, serverConfig: McpServerConfig) => void;
}

export function McpServersView({ config, onAddToAllProjects }: McpServersViewProps) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newServerName, setNewServerName] = useState("");
  const [newServerJson, setNewServerJson] = useState("");
  const [jsonError, setJsonError] = useState("");

  const mcpServersWithProjects = useMemo(() => {
    const serverMap = new Map<string, McpServerWithProjects>();

    if (config.projects) {
      Object.entries(config.projects).forEach(([projectPath, projectConfig]) => {
        const mcpServers = projectConfig.mcpServers || {};
        Object.entries(mcpServers).forEach(([serverName, serverConfig]) => {
          const existing = serverMap.get(serverName);
          if (existing) {
            existing.projects.push(projectPath);
            existing.projectCount++;
          } else {
            serverMap.set(serverName, {
              name: serverName,
              config: serverConfig,
              projects: [projectPath],
              projectCount: 1,
            });
          }
        });
      });
    }

    return Array.from(serverMap.values()).sort((a, b) => b.projectCount - a.projectCount);
  }, [config]);

  const totalProjects = Object.keys(config.projects || {}).length;

  const handleAddToAll = () => {
    setJsonError("");

    if (!newServerName.trim()) {
      setJsonError("Server name is required");
      return;
    }

    try {
      const serverConfig = JSON.parse(newServerJson) as McpServerConfig;
      onAddToAllProjects(newServerName.trim(), serverConfig);
      setIsAddModalOpen(false);
      setNewServerName("");
      setNewServerJson("");
    } catch {
      setJsonError("Invalid JSON configuration");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          All MCP Servers
        </h2>
        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          data-testid="add-to-all-projects-btn"
          className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 4v16m8-8H4"
            />
          </svg>
          Add to All Projects
        </button>
      </div>

      {mcpServersWithProjects.length === 0 ? (
        <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-800">
          <p className="text-zinc-500 dark:text-zinc-400">
            No MCP servers configured in any project
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {mcpServersWithProjects.map((server) => {
            const serverType = server.config.type || (server.config.command ? "stdio" : "http");

            return (
              <div
                key={server.name}
                className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800"
                data-testid={`mcp-server-${server.name}`}
              >
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {server.name}
                      </span>
                      <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-xs text-zinc-600 dark:bg-zinc-700 dark:text-zinc-400">
                        {serverType}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                      {server.config.url || server.config.command || ""}
                    </p>
                  </div>
                  <div className="ml-4 flex flex-col items-end">
                    <span
                      className="rounded-full bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900 dark:text-blue-300"
                      data-testid={`mcp-server-${server.name}-count`}
                    >
                      {server.projectCount} / {totalProjects} projects
                    </span>
                  </div>
                </div>
                <div className="mt-3">
                  <p className="mb-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Used in:
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {server.projects.map((projectPath) => {
                      const projectName = projectPath.split("/").pop() || projectPath;
                      return (
                        <span
                          key={projectPath}
                          className="rounded bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300"
                          title={projectPath}
                        >
                          {projectName}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setNewServerName("");
          setNewServerJson("");
          setJsonError("");
        }}
        title="Add MCP Server to All Projects"
        testId="add-to-all-modal"
      >
        <div className="space-y-4">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            This will add the MCP server to all {totalProjects} projects.
          </p>
          <div>
            <label
              htmlFor="allServerName"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Server Name
            </label>
            <input
              type="text"
              id="allServerName"
              value={newServerName}
              onChange={(e) => setNewServerName(e.target.value)}
              data-testid="add-to-all-server-name-input"
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
              placeholder="e.g., my-server"
            />
          </div>
          <div>
            <label
              htmlFor="allServerJson"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              JSON Configuration
            </label>
            <textarea
              id="allServerJson"
              value={newServerJson}
              onChange={(e) => setNewServerJson(e.target.value)}
              data-testid="add-to-all-server-json-input"
              rows={8}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
              placeholder='{"command": "npx", "args": ["@example/mcp-server"]}'
            />
          </div>
          {jsonError && (
            <p
              className="text-sm text-red-500"
              data-testid="add-to-all-error"
            >
              {jsonError}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setIsAddModalOpen(false);
                setNewServerName("");
                setNewServerJson("");
                setJsonError("");
              }}
              className="rounded-md border border-zinc-300 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-700"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAddToAll}
              data-testid="add-to-all-submit"
              className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
            >
              Add to All Projects
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
