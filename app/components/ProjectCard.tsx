"use client";

import { useState } from "react";
import type { ProjectConfig, McpServerConfig } from "@/app/types";
import { Toggle } from "./Toggle";
import { Modal } from "./Modal";

interface ProjectCardProps {
  projectPath: string;
  projectConfig: ProjectConfig;
  onToggleMcpServer: (serverName: string, enabled: boolean) => void;
  onAddMcpServer: (serverName: string, config: McpServerConfig) => void;
  onRemoveMcpServer: (serverName: string) => void;
  isSelected?: boolean;
  onSelectionChange?: (selected: boolean) => void;
  showSelection?: boolean;
  isCloneMode?: boolean;
  isSourceProject?: boolean;
  onSourceSelect?: () => void;
}

export function ProjectCard({
  projectPath,
  projectConfig,
  onToggleMcpServer,
  onAddMcpServer,
  onRemoveMcpServer,
  isSelected = false,
  onSelectionChange,
  showSelection = false,
  isCloneMode = false,
  isSourceProject = false,
  onSourceSelect,
}: ProjectCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newServerName, setNewServerName] = useState("");
  const [newServerJson, setNewServerJson] = useState("");
  const [jsonError, setJsonError] = useState("");

  const mcpServers = projectConfig.mcpServers || {};
  const disabledServers = projectConfig.disabledMcpServers || [];
  const serverNames = Object.keys(mcpServers);

  const projectName = projectPath.split("/").pop() || projectPath;

  const isServerEnabled = (serverName: string) => {
    return !disabledServers.includes(serverName);
  };

  const handleAddServer = () => {
    setJsonError("");

    if (!newServerName.trim()) {
      setJsonError("Server name is required");
      return;
    }

    try {
      const config = JSON.parse(newServerJson) as McpServerConfig;
      onAddMcpServer(newServerName.trim(), config);
      setIsAddModalOpen(false);
      setNewServerName("");
      setNewServerJson("");
    } catch {
      setJsonError("Invalid JSON configuration");
    }
  };

  const testIdPrefix = `project-${projectName.toLowerCase().replace(/\./g, "-")}`;

  const getBorderClass = () => {
    if (isSourceProject) {
      return "border-green-500 ring-2 ring-green-500/20";
    }
    if (isSelected) {
      return "border-blue-500 ring-2 ring-blue-500/20";
    }
    return "border-zinc-200 dark:border-zinc-700";
  };

  return (
    <div
      className={`rounded-lg border bg-white dark:bg-zinc-800 ${getBorderClass()}`}
      data-testid={testIdPrefix}
    >
      {/* Source project badge */}
      {isSourceProject && (
        <div className="border-b border-green-200 bg-green-50 px-4 py-2 dark:border-green-900 dark:bg-green-900/20" data-testid={`${testIdPrefix}-source-badge`}>
          <span className="text-sm font-medium text-green-700 dark:text-green-300">Source Project</span>
        </div>
      )}
      <div className="flex items-center p-4">
        {/* Clone mode: Radio button for source selection (when no source selected yet) */}
        {isCloneMode && !showSelection && (
          <div className="mr-3 flex items-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSourceSelect?.();
              }}
              data-testid={`${testIdPrefix}-source-select`}
              className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-zinc-300 hover:border-green-500 dark:border-zinc-600 dark:hover:border-green-400"
            >
              {isSourceProject && (
                <div className="h-3 w-3 rounded-full bg-green-500" />
              )}
            </button>
          </div>
        )}
        {/* Target selection: Checkbox (when source is selected) */}
        {showSelection && !isSourceProject && (
          <div className="mr-3 flex items-center">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={(e) => onSelectionChange?.(e.target.checked)}
              onClick={(e) => e.stopPropagation()}
              data-testid={`${testIdPrefix}-checkbox`}
              className="h-5 w-5 rounded border-zinc-300 text-blue-600 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-800"
            />
          </div>
        )}
        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex flex-1 items-center justify-between text-left"
          data-testid={`${testIdPrefix}-header`}
        >
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-lg font-medium text-zinc-900 dark:text-zinc-100">
              {projectName}
            </h3>
            <p className="truncate text-sm text-zinc-500 dark:text-zinc-400">
              {projectPath}
            </p>
          </div>
          <div className="ml-4 flex items-center gap-3">
            <span className="rounded-full bg-zinc-100 px-2 py-1 text-xs text-zinc-600 dark:bg-zinc-700 dark:text-zinc-300">
              {serverNames.length} MCP server{serverNames.length !== 1 ? "s" : ""}
            </span>
            <svg
              className={`h-5 w-5 text-zinc-500 transition-transform ${
                isExpanded ? "rotate-180" : ""
              }`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </div>
        </button>
      </div>

      {isExpanded && (
        <div className="border-t border-zinc-200 p-4 dark:border-zinc-700">
          {serverNames.length === 0 ? (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              No MCP servers configured
            </p>
          ) : (
            <div className="space-y-3">
              {serverNames.map((serverName) => {
                const serverConfig = mcpServers[serverName];
                const enabled = isServerEnabled(serverName);
                const serverType = serverConfig.type || (serverConfig.command ? "stdio" : "http");

                return (
                  <div
                    key={serverName}
                    className="flex items-center justify-between rounded-md bg-zinc-50 p-3 dark:bg-zinc-900"
                    data-testid={`${testIdPrefix}-server-${serverName}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">
                          {serverName}
                        </span>
                        <span className="rounded bg-zinc-200 px-1.5 py-0.5 text-xs text-zinc-600 dark:bg-zinc-700 dark:text-zinc-400">
                          {serverType}
                        </span>
                      </div>
                      <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                        {serverConfig.url || serverConfig.command || ""}
                      </p>
                    </div>
                    <div className="ml-4 flex items-center gap-3">
                      <Toggle
                        enabled={enabled}
                        onToggle={() => onToggleMcpServer(serverName, !enabled)}
                        testId={`${testIdPrefix}-server-${serverName}-toggle`}
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveMcpServer(serverName)}
                        data-testid={`${testIdPrefix}-server-${serverName}-remove`}
                        className="rounded p-1 text-zinc-400 hover:bg-zinc-200 hover:text-red-500 dark:hover:bg-zinc-700"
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
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            data-testid={`${testIdPrefix}-add-server-btn`}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-md border-2 border-dashed border-zinc-300 p-3 text-sm text-zinc-600 hover:border-blue-400 hover:text-blue-600 dark:border-zinc-600 dark:text-zinc-400 dark:hover:border-blue-500 dark:hover:text-blue-400"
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
            Add MCP Server
          </button>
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
        title="Add MCP Server"
        testId={`${testIdPrefix}-add-server-modal`}
      >
        <div className="space-y-4">
          <div>
            <label
              htmlFor="serverName"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Server Name
            </label>
            <input
              type="text"
              id="serverName"
              value={newServerName}
              onChange={(e) => setNewServerName(e.target.value)}
              data-testid={`${testIdPrefix}-add-server-name-input`}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
              placeholder="e.g., my-server"
            />
          </div>
          <div>
            <label
              htmlFor="serverJson"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              JSON Configuration
            </label>
            <textarea
              id="serverJson"
              value={newServerJson}
              onChange={(e) => setNewServerJson(e.target.value)}
              data-testid={`${testIdPrefix}-add-server-json-input`}
              rows={8}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
              placeholder='{"command": "npx", "args": ["@example/mcp-server"]}'
            />
          </div>
          {jsonError && (
            <p
              className="text-sm text-red-500"
              data-testid={`${testIdPrefix}-add-server-error`}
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
              onClick={handleAddServer}
              data-testid={`${testIdPrefix}-add-server-submit`}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
            >
              Add Server
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
