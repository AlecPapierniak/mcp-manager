"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ClaudeConfig, McpServerConfig } from "@/app/types";
import { ProjectCard } from "./ProjectCard";
import { McpServersView } from "./McpServersView";
import { Modal } from "./Modal";

type ViewMode = "projects" | "servers";
type SelectionMode = "none" | "select" | "clone";

/**
 * Fuzzy search that matches if all characters in the query appear
 * in order within the target string (case-insensitive).
 * Example: "wel" matches "Monolith.Twelve" because w-e-l appear in order in "Twelve"
 */
function fuzzyMatch(query: string, target: string): boolean {
  const queryLower = query.toLowerCase();
  const targetLower = target.toLowerCase();

  let queryIndex = 0;
  for (let i = 0; i < targetLower.length && queryIndex < queryLower.length; i++) {
    if (targetLower[i] === queryLower[queryIndex]) {
      queryIndex++;
    }
  }

  return queryIndex === queryLower.length;
}

async function fetchConfig(): Promise<ClaudeConfig> {
  const response = await fetch("/api/claude-config");
  if (!response.ok) {
    throw new Error("Failed to fetch config");
  }
  return response.json();
}

async function updateConfig(config: ClaudeConfig): Promise<void> {
  const response = await fetch("/api/claude-config", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(config),
  });
  if (!response.ok) {
    throw new Error("Failed to update config");
  }
}

export function McpManager() {
  const [viewMode, setViewMode] = useState<ViewMode>("projects");
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set());
  const [selectionMode, setSelectionMode] = useState<SelectionMode>("none");
  const [isAddToSelectedModalOpen, setIsAddToSelectedModalOpen] = useState(false);
  const [newServerName, setNewServerName] = useState("");
  const [newServerJson, setNewServerJson] = useState("");
  const [jsonError, setJsonError] = useState("");
  // Clone mode state
  const [sourceProject, setSourceProject] = useState<string | null>(null);
  const [isCloneModalOpen, setIsCloneModalOpen] = useState(false);
  const [isMergeMode, setIsMergeMode] = useState(false);
  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const queryClient = useQueryClient();

  const { data: config, isLoading, error } = useQuery({
    queryKey: ["claude-config"],
    queryFn: fetchConfig,
  });

  const mutation = useMutation({
    mutationFn: updateConfig,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["claude-config"] });
    },
  });

  const handleToggleMcpServer = (projectPath: string, serverName: string, enabled: boolean) => {
    if (!config) return;

    const updatedConfig = { ...config };
    const project = updatedConfig.projects?.[projectPath];
    if (!project) return;

    if (!project.disabledMcpServers) {
      project.disabledMcpServers = [];
    }

    if (enabled) {
      project.disabledMcpServers = project.disabledMcpServers.filter(
        (name) => name !== serverName
      );
    } else {
      if (!project.disabledMcpServers.includes(serverName)) {
        project.disabledMcpServers.push(serverName);
      }
    }

    mutation.mutate(updatedConfig);
  };

  const handleAddMcpServer = (
    projectPath: string,
    serverName: string,
    serverConfig: McpServerConfig
  ) => {
    if (!config) return;

    const updatedConfig = { ...config };
    const project = updatedConfig.projects?.[projectPath];
    if (!project) return;

    if (!project.mcpServers) {
      project.mcpServers = {};
    }

    project.mcpServers[serverName] = serverConfig;
    mutation.mutate(updatedConfig);
  };

  const handleRemoveMcpServer = (projectPath: string, serverName: string) => {
    if (!config) return;

    const updatedConfig = { ...config };
    const project = updatedConfig.projects?.[projectPath];
    if (!project || !project.mcpServers) return;

    delete project.mcpServers[serverName];

    if (project.disabledMcpServers) {
      project.disabledMcpServers = project.disabledMcpServers.filter(
        (name) => name !== serverName
      );
    }

    mutation.mutate(updatedConfig);
  };

  const handleAddToAllProjects = (serverName: string, serverConfig: McpServerConfig) => {
    if (!config || !config.projects) return;

    const updatedConfig = { ...config };

    Object.keys(updatedConfig.projects!).forEach((projectPath) => {
      const project = updatedConfig.projects![projectPath];
      if (!project.mcpServers) {
        project.mcpServers = {};
      }
      project.mcpServers[serverName] = serverConfig;
    });

    mutation.mutate(updatedConfig);
  };

  const handleAddToSelectedProjects = () => {
    setJsonError("");

    if (!newServerName.trim()) {
      setJsonError("Server name is required");
      return;
    }

    try {
      const serverConfig = JSON.parse(newServerJson) as McpServerConfig;

      if (!config || !config.projects) return;

      const updatedConfig = { ...config };

      selectedProjects.forEach((projectPath) => {
        const project = updatedConfig.projects![projectPath];
        if (project) {
          if (!project.mcpServers) {
            project.mcpServers = {};
          }
          project.mcpServers[newServerName.trim()] = serverConfig;
        }
      });

      mutation.mutate(updatedConfig);
      setIsAddToSelectedModalOpen(false);
      setNewServerName("");
      setNewServerJson("");
      setSelectedProjects(new Set());
      setSelectionMode("none");
    } catch {
      setJsonError("Invalid JSON configuration");
    }
  };

  const handleCloneServers = () => {
    if (!config || !config.projects || !sourceProject) return;

    const sourceProjectConfig = config.projects[sourceProject];
    if (!sourceProjectConfig) return;

    const sourceServers = sourceProjectConfig.mcpServers || {};

    const updatedConfig = { ...config };

    selectedProjects.forEach((targetPath) => {
      if (targetPath === sourceProject) return; // Skip source project

      const targetProject = updatedConfig.projects![targetPath];
      if (!targetProject) return;

      if (isMergeMode) {
        // Merge mode: Add servers from source that don't exist in target, keep existing
        if (!targetProject.mcpServers) {
          targetProject.mcpServers = {};
        }
        Object.entries(sourceServers).forEach(([serverName, serverConfig]) => {
          if (!targetProject.mcpServers![serverName]) {
            targetProject.mcpServers![serverName] = { ...serverConfig };
          }
        });
      } else {
        // Replace mode: Make target match source exactly
        targetProject.mcpServers = { ...sourceServers };
        // Also clear disabled servers since we're replacing everything
        targetProject.disabledMcpServers = [...(sourceProjectConfig.disabledMcpServers || [])];
      }
    });

    mutation.mutate(updatedConfig);
    setIsCloneModalOpen(false);
    setSourceProject(null);
    setSelectedProjects(new Set());
    setSelectionMode("none");
    setIsMergeMode(false);
  };

  const handleProjectSelectionChange = (projectPath: string, selected: boolean) => {
    setSelectedProjects((prev) => {
      const newSet = new Set(prev);
      if (selected) {
        newSet.add(projectPath);
      } else {
        newSet.delete(projectPath);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (!config?.projects) return;
    const allPaths = Object.keys(config.projects);
    // Filter by search query if present
    const visiblePaths = searchQuery.trim()
      ? allPaths.filter((path) => fuzzyMatch(searchQuery, path))
      : allPaths;

    if (selectionMode === "clone" && sourceProject) {
      // In clone mode, select all visible except source project
      const allExceptSource = visiblePaths.filter(p => p !== sourceProject);
      setSelectedProjects(new Set(allExceptSource));
    } else {
      setSelectedProjects(new Set(visiblePaths));
    }
  };

  const handleDeselectAll = () => {
    setSelectedProjects(new Set());
  };

  const enterSelectionMode = () => {
    setSelectionMode("select");
    setSelectedProjects(new Set());
  };

  const enterCloneMode = () => {
    setSelectionMode("clone");
    setSelectedProjects(new Set());
    setSourceProject(null);
  };

  const exitSelectionMode = () => {
    setSelectionMode("none");
    setSelectedProjects(new Set());
    setSourceProject(null);
    setIsMergeMode(false);
  };

  const handleSourceProjectSelect = (projectPath: string) => {
    setSourceProject(projectPath);
    // Clear selected projects when source changes
    setSelectedProjects(new Set());
  };

  // Derive projects and filtered paths - must be before early returns to follow rules of hooks
  const projects = config?.projects || {};
  const projectPaths = Object.keys(projects);

  // Filter projects based on search query using fuzzy matching
  const filteredProjectPaths = useMemo(() => {
    if (!searchQuery.trim()) {
      return projectPaths;
    }
    return projectPaths.filter((path) => fuzzyMatch(searchQuery, path));
  }, [projectPaths, searchQuery]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="mt-2 text-zinc-600 dark:text-zinc-400">Loading configuration...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-red-500">Error loading configuration</p>
          <p className="mt-1 text-sm text-zinc-500">{error.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-900">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-800">
        <div className="mx-auto max-w-4xl px-4 py-4">
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            MCP Server Manager
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Manage MCP servers for your Claude projects
          </p>
        </div>
      </header>

      <nav className="border-b border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-800">
        <div className="mx-auto max-w-4xl px-4">
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setViewMode("projects")}
              data-testid="nav-projects"
              className={`border-b-2 px-1 py-3 text-sm font-medium ${
                viewMode === "projects"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300"
              }`}
            >
              Projects ({projectPaths.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode("servers")}
              data-testid="nav-servers"
              className={`border-b-2 px-1 py-3 text-sm font-medium ${
                viewMode === "servers"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300"
              }`}
            >
              MCP Servers
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-4xl px-4 py-6">
        {mutation.isPending && (
          <div
            className="mb-4 rounded-md bg-blue-50 p-3 text-sm text-blue-700 dark:bg-blue-900/20 dark:text-blue-300"
            data-testid="saving-indicator"
          >
            Saving changes...
          </div>
        )}

        {viewMode === "projects" ? (
          <div className="space-y-4">
            {/* Search input */}
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <svg
                  className="h-5 w-5 text-zinc-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects..."
                data-testid="project-search-input"
                className="w-full rounded-lg border border-zinc-200 bg-white py-2 pl-10 pr-4 text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:placeholder-zinc-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  data-testid="clear-search-btn"
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
                >
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>

            {projectPaths.length > 0 && (
              <div className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-700 dark:bg-zinc-800">
                {/* Mode selection buttons */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {selectionMode === "none" ? (
                      <>
                        <button
                          type="button"
                          onClick={enterSelectionMode}
                          data-testid="toggle-selection-mode"
                          className="rounded-md bg-zinc-100 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-600"
                        >
                          Select Projects
                        </button>
                        <button
                          type="button"
                          onClick={enterCloneMode}
                          data-testid="clone-servers-btn"
                          className="rounded-md bg-zinc-100 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-600"
                        >
                          Clone Servers
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={exitSelectionMode}
                        data-testid="toggle-selection-mode"
                        className="rounded-md bg-blue-100 px-3 py-1.5 text-sm font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                      >
                        Cancel Selection
                      </button>
                    )}
                    {selectionMode !== "none" && (
                      <>
                        <button
                          type="button"
                          onClick={handleSelectAll}
                          data-testid="select-all-btn"
                          className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          onClick={handleDeselectAll}
                          data-testid="deselect-all-btn"
                          className="text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300"
                        >
                          Deselect All
                        </button>
                      </>
                    )}
                  </div>

                  {/* Selection mode: Add to Selected */}
                  {selectionMode === "select" && selectedProjects.size > 0 && (
                    <div className="flex items-center gap-3">
                      <span
                        className="text-sm text-zinc-600 dark:text-zinc-400"
                        data-testid="selected-count"
                      >
                        {selectedProjects.size} selected
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsAddToSelectedModalOpen(true)}
                        data-testid="add-to-selected-btn"
                        className="flex items-center gap-2 rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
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
                        Add to Selected
                      </button>
                    </div>
                  )}

                  {/* Clone mode: Clone button */}
                  {selectionMode === "clone" && sourceProject && selectedProjects.size > 0 && (
                    <div className="flex items-center gap-3">
                      <span
                        className="text-sm text-zinc-600 dark:text-zinc-400"
                        data-testid="selected-count"
                      >
                        {selectedProjects.size} target{selectedProjects.size !== 1 ? "s" : ""}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsCloneModalOpen(true)}
                        data-testid="clone-to-selected-btn"
                        className="flex items-center gap-2 rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700"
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
                            d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                          />
                        </svg>
                        Clone to Selected
                      </button>
                    </div>
                  )}
                </div>

                {/* Clone mode instructions */}
                {selectionMode === "clone" && (
                  <div className="mt-3 rounded-md bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-300" data-testid="clone-instructions">
                    {!sourceProject ? (
                      <p><strong>Step 1:</strong> Select a source project (the project to clone MCP servers from)</p>
                    ) : (
                      <p><strong>Step 2:</strong> Select target projects to clone MCP servers to</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {projectPaths.length === 0 ? (
              <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-800">
                <p className="text-zinc-500 dark:text-zinc-400">
                  No projects found in ~/.claude.json
                </p>
              </div>
            ) : filteredProjectPaths.length === 0 ? (
              <div className="rounded-lg border border-zinc-200 bg-white p-8 text-center dark:border-zinc-700 dark:bg-zinc-800" data-testid="no-search-results">
                <p className="text-zinc-500 dark:text-zinc-400">
                  No projects match &quot;{searchQuery}&quot;
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="mt-2 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  Clear search
                </button>
              </div>
            ) : (
              filteredProjectPaths.map((projectPath) => (
                <ProjectCard
                  key={projectPath}
                  projectPath={projectPath}
                  projectConfig={projects[projectPath]}
                  onToggleMcpServer={(serverName, enabled) =>
                    handleToggleMcpServer(projectPath, serverName, enabled)
                  }
                  onAddMcpServer={(serverName, serverConfig) =>
                    handleAddMcpServer(projectPath, serverName, serverConfig)
                  }
                  onRemoveMcpServer={(serverName) =>
                    handleRemoveMcpServer(projectPath, serverName)
                  }
                  showSelection={selectionMode === "select" || (selectionMode === "clone" && sourceProject !== null)}
                  isSelected={selectedProjects.has(projectPath)}
                  onSelectionChange={(selected) =>
                    handleProjectSelectionChange(projectPath, selected)
                  }
                  isCloneMode={selectionMode === "clone"}
                  isSourceProject={sourceProject === projectPath}
                  onSourceSelect={() => handleSourceProjectSelect(projectPath)}
                />
              ))
            )}
          </div>
        ) : (
          <McpServersView
            config={config || { projects: {} }}
            onAddToAllProjects={handleAddToAllProjects}
          />
        )}

        <Modal
          isOpen={isAddToSelectedModalOpen}
          onClose={() => {
            setIsAddToSelectedModalOpen(false);
            setNewServerName("");
            setNewServerJson("");
            setJsonError("");
          }}
          title="Add MCP Server to Selected Projects"
          testId="add-to-selected-modal"
        >
          <div className="space-y-4">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              This will add the MCP server to {selectedProjects.size} selected project
              {selectedProjects.size !== 1 ? "s" : ""}.
            </p>
            <div>
              <label
                htmlFor="selectedServerName"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                Server Name
              </label>
              <input
                type="text"
                id="selectedServerName"
                value={newServerName}
                onChange={(e) => setNewServerName(e.target.value)}
                data-testid="add-to-selected-server-name-input"
                className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                placeholder="e.g., my-server"
              />
            </div>
            <div>
              <label
                htmlFor="selectedServerJson"
                className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
              >
                JSON Configuration
              </label>
              <textarea
                id="selectedServerJson"
                value={newServerJson}
                onChange={(e) => setNewServerJson(e.target.value)}
                data-testid="add-to-selected-server-json-input"
                rows={8}
                className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 placeholder-zinc-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-100"
                placeholder='{"command": "npx", "args": ["@example/mcp-server"]}'
              />
            </div>
            {jsonError && (
              <p
                className="text-sm text-red-500"
                data-testid="add-to-selected-error"
              >
                {jsonError}
              </p>
            )}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsAddToSelectedModalOpen(false);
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
                onClick={handleAddToSelectedProjects}
                data-testid="add-to-selected-submit"
                className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
              >
                Add to Selected Projects
              </button>
            </div>
          </div>
        </Modal>

        <Modal
          isOpen={isCloneModalOpen}
          onClose={() => {
            setIsCloneModalOpen(false);
            setIsMergeMode(false);
          }}
          title="Clone MCP Servers"
          testId="clone-modal"
        >
          <div className="space-y-4">
            <div className="rounded-md bg-zinc-100 p-3 dark:bg-zinc-900">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                <strong>Source:</strong> {sourceProject?.split("/").pop() || sourceProject}
              </p>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                <strong>Targets:</strong> {selectedProjects.size} project{selectedProjects.size !== 1 ? "s" : ""}
              </p>
            </div>

            <div className="rounded-md border border-zinc-200 p-4 dark:border-zinc-700">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="mergeMode"
                  checked={isMergeMode}
                  onChange={(e) => setIsMergeMode(e.target.checked)}
                  data-testid="clone-merge-mode-checkbox"
                  className="mt-1 h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-500 dark:border-zinc-600 dark:bg-zinc-800"
                />
                <div>
                  <label
                    htmlFor="mergeMode"
                    className="block text-sm font-medium text-zinc-900 dark:text-zinc-100"
                  >
                    Merge mode
                  </label>
                  <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                    {isMergeMode
                      ? "Add MCP servers from source that don't exist in targets. Existing servers in targets will be kept."
                      : "Replace all MCP servers in targets with those from source. Existing servers will be removed."}
                  </p>
                </div>
              </div>
            </div>

            {!isMergeMode && (
              <div className="rounded-md bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-300" data-testid="clone-replace-warning">
                <strong>Warning:</strong> This will replace all MCP servers in the target projects. Any servers not in the source project will be removed.
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsCloneModalOpen(false);
                  setIsMergeMode(false);
                }}
                className="rounded-md border border-zinc-300 px-4 py-2 text-sm text-zinc-700 hover:bg-zinc-50 dark:border-zinc-600 dark:text-zinc-300 dark:hover:bg-zinc-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCloneServers}
                data-testid="clone-submit"
                className="rounded-md bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700"
              >
                {isMergeMode ? "Merge Servers" : "Replace Servers"}
              </button>
            </div>
          </div>
        </Modal>
      </main>
    </div>
  );
}
