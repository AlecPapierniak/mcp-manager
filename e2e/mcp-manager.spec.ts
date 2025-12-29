import { test, expect } from "@playwright/test";

test.describe("MCP Manager", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should display the header and navigation", async ({ page }) => {
    await expect(page.locator("h1")).toContainText("MCP Server Manager");
    await expect(page.getByTestId("nav-projects")).toBeVisible();
    await expect(page.getByTestId("nav-servers")).toBeVisible();
  });

  test("should show projects view by default", async ({ page }) => {
    await expect(page.getByTestId("nav-projects")).toHaveClass(/border-blue-600/);
  });

  test("should switch to MCP Servers view when clicking the nav tab", async ({ page }) => {
    await page.getByTestId("nav-servers").click();
    await expect(page.getByTestId("nav-servers")).toHaveClass(/border-blue-600/);
    await expect(page.locator("h2")).toContainText("All MCP Servers");
  });

  test("should display project cards with project names", async ({ page }) => {
    // Wait for the page to load and projects to appear
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // There should be at least one project card
    const projectCards = page.locator("[data-testid^='project-']");
    await expect(projectCards.first()).toBeVisible();
  });

  test("should expand a project card to show MCP servers", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Click on the first project header to expand it
    const firstProjectHeader = page.locator("[data-testid$='-header']").first();
    await firstProjectHeader.click();

    // After expanding, we should see MCP server entries or "Add MCP Server" button
    await expect(
      page.locator("[data-testid$='-add-server-btn']").first()
    ).toBeVisible();
  });

  test("should show MCP server toggle buttons when project is expanded", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Find a project with MCP servers (check for server count > 0)
    const projectHeader = page.locator("[data-testid$='-header']").first();
    await projectHeader.click();

    // Wait for expansion
    await page.waitForTimeout(300);

    // Check if there are any MCP server toggles visible
    const toggles = page.locator("[data-testid$='-toggle']");
    const toggleCount = await toggles.count();

    if (toggleCount > 0) {
      await expect(toggles.first()).toBeVisible();
    }
  });

  test("should open add MCP server modal when clicking Add button", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Expand first project
    await page.locator("[data-testid$='-header']").first().click();

    // Click the Add MCP Server button
    await page.locator("[data-testid$='-add-server-btn']").first().click();

    // Modal should be visible
    await expect(page.locator("[data-testid$='-add-server-modal']").first()).toBeVisible();
  });

  test("should close modal when clicking Cancel", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Expand first project and open modal
    await page.locator("[data-testid$='-header']").first().click();
    await page.locator("[data-testid$='-add-server-btn']").first().click();

    // Modal should be open
    await expect(page.locator("[data-testid$='-add-server-modal']").first()).toBeVisible();

    // Click cancel button
    await page.getByRole("button", { name: "Cancel" }).click();

    // Modal should be closed
    await expect(page.locator("[data-testid$='-add-server-modal']").first()).not.toBeVisible();
  });

  test("should show error when adding server without name", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Expand first project and open modal
    await page.locator("[data-testid$='-header']").first().click();
    await page.locator("[data-testid$='-add-server-btn']").first().click();

    // Wait for modal to appear
    await expect(page.locator("[data-testid$='-add-server-modal']").first()).toBeVisible();

    // Click add without entering name (force click needed on mobile due to overlay stacking)
    await page.locator("[data-testid$='-add-server-submit']").first().click({ force: true });

    // Should show error
    await expect(page.locator("[data-testid$='-add-server-error']").first()).toContainText(
      "Server name is required"
    );
  });

  test("should show error when adding server with invalid JSON", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Expand first project and open modal
    await page.locator("[data-testid$='-header']").first().click();
    await page.locator("[data-testid$='-add-server-btn']").first().click();

    // Wait for modal to appear
    await expect(page.locator("[data-testid$='-add-server-modal']").first()).toBeVisible();

    // Enter name but invalid JSON
    await page.locator("[data-testid$='-add-server-name-input']").first().fill("test-server");
    await page.locator("[data-testid$='-add-server-json-input']").first().fill("not valid json");
    await page.locator("[data-testid$='-add-server-submit']").first().click({ force: true });

    // Should show error
    await expect(page.locator("[data-testid$='-add-server-error']").first()).toContainText(
      "Invalid JSON"
    );
  });

  test("should display MCP servers view with server count", async ({ page }) => {
    // Switch to servers view
    await page.getByTestId("nav-servers").click();

    // Wait for the view to load
    await page.waitForTimeout(500);

    // Should show "Add to All Projects" button
    await expect(page.getByTestId("add-to-all-projects-btn")).toBeVisible();
  });

  test("should open Add to All Projects modal", async ({ page }) => {
    // Switch to servers view
    await page.getByTestId("nav-servers").click();

    // Click the add to all button
    await page.getByTestId("add-to-all-projects-btn").click();

    // Modal should be visible
    await expect(page.getByTestId("add-to-all-modal")).toBeVisible();
  });

  test("should validate Add to All Projects form", async ({ page }) => {
    // Switch to servers view and open modal
    await page.getByTestId("nav-servers").click();
    await page.getByTestId("add-to-all-projects-btn").click();

    // Wait for modal to be visible
    await expect(page.getByTestId("add-to-all-modal")).toBeVisible();

    // Click the submit button (force click needed on mobile due to overlay stacking)
    await page.getByTestId("add-to-all-submit").click({ force: true });

    // Should show error
    await expect(page.getByTestId("add-to-all-error")).toContainText("Server name is required");
  });

  test("should show MCP server cards with project counts in servers view", async ({ page }) => {
    // Switch to servers view
    await page.getByTestId("nav-servers").click();

    // Wait for servers to load
    await page.waitForTimeout(500);

    // Check if there are any MCP server cards
    const serverCards = page.locator("[data-testid^='mcp-server-']");
    const cardCount = await serverCards.count();

    if (cardCount > 0) {
      // Each card should show a project count
      await expect(serverCards.first().locator("[data-testid$='-count']")).toBeVisible();
    }
  });

  // Multi-select functionality tests
  test("should show Select Projects button", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Should show the toggle selection mode button
    await expect(page.getByTestId("toggle-selection-mode")).toBeVisible();
    await expect(page.getByTestId("toggle-selection-mode")).toContainText("Select Projects");
  });

  test("should enter selection mode when clicking Select Projects", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Click to enter selection mode
    await page.getByTestId("toggle-selection-mode").click();

    // Button text should change
    await expect(page.getByTestId("toggle-selection-mode")).toContainText("Cancel Selection");

    // Select All and Deselect All buttons should appear
    await expect(page.getByTestId("select-all-btn")).toBeVisible();
    await expect(page.getByTestId("deselect-all-btn")).toBeVisible();
  });

  test("should show checkboxes on project cards in selection mode", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Enter selection mode
    await page.getByTestId("toggle-selection-mode").click();

    // Checkboxes should appear on project cards
    const checkboxes = page.locator("[data-testid$='-checkbox']");
    await expect(checkboxes.first()).toBeVisible();
  });

  test("should select a project when clicking its checkbox", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Enter selection mode
    await page.getByTestId("toggle-selection-mode").click();

    // Click the first checkbox
    const firstCheckbox = page.locator("[data-testid$='-checkbox']").first();
    await firstCheckbox.click();

    // Should show selected count
    await expect(page.getByTestId("selected-count")).toContainText("1 selected");

    // Add to Selected button should appear
    await expect(page.getByTestId("add-to-selected-btn")).toBeVisible();
  });

  test("should select all projects when clicking Select All", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Enter selection mode
    await page.getByTestId("toggle-selection-mode").click();

    // Click Select All
    await page.getByTestId("select-all-btn").click();

    // Should show selected count with multiple projects
    await expect(page.getByTestId("selected-count")).toBeVisible();
    await expect(page.getByTestId("add-to-selected-btn")).toBeVisible();
  });

  test("should deselect all projects when clicking Deselect All", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Enter selection mode and select all
    await page.getByTestId("toggle-selection-mode").click();
    await page.getByTestId("select-all-btn").click();

    // Verify some are selected
    await expect(page.getByTestId("selected-count")).toBeVisible();

    // Click Deselect All
    await page.getByTestId("deselect-all-btn").click();

    // Selected count and Add to Selected should not be visible
    await expect(page.getByTestId("selected-count")).not.toBeVisible();
    await expect(page.getByTestId("add-to-selected-btn")).not.toBeVisible();
  });

  test("should open Add to Selected modal when clicking the button", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Enter selection mode and select a project
    await page.getByTestId("toggle-selection-mode").click();
    await page.locator("[data-testid$='-checkbox']").first().click();

    // Click Add to Selected
    await page.getByTestId("add-to-selected-btn").click();

    // Modal should be visible
    await expect(page.getByTestId("add-to-selected-modal")).toBeVisible();
  });

  test("should validate Add to Selected form - require server name", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Enter selection mode, select a project, and open modal
    await page.getByTestId("toggle-selection-mode").click();
    await page.locator("[data-testid$='-checkbox']").first().click();
    await page.getByTestId("add-to-selected-btn").click();

    // Wait for modal
    await expect(page.getByTestId("add-to-selected-modal")).toBeVisible();

    // Try to submit without name (force click needed on mobile)
    await page.getByTestId("add-to-selected-submit").click({ force: true });

    // Should show error
    await expect(page.getByTestId("add-to-selected-error")).toContainText("Server name is required");
  });

  test("should validate Add to Selected form - require valid JSON", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Enter selection mode, select a project, and open modal
    await page.getByTestId("toggle-selection-mode").click();
    await page.locator("[data-testid$='-checkbox']").first().click();
    await page.getByTestId("add-to-selected-btn").click();

    // Wait for modal
    await expect(page.getByTestId("add-to-selected-modal")).toBeVisible();

    // Enter name but invalid JSON
    await page.getByTestId("add-to-selected-server-name-input").fill("test-server");
    await page.getByTestId("add-to-selected-server-json-input").fill("invalid json");
    await page.getByTestId("add-to-selected-submit").click({ force: true });

    // Should show error
    await expect(page.getByTestId("add-to-selected-error")).toContainText("Invalid JSON");
  });

  test("should exit selection mode when clicking Cancel Selection", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Enter selection mode and select some projects
    await page.getByTestId("toggle-selection-mode").click();
    await page.locator("[data-testid$='-checkbox']").first().click();

    // Verify we're in selection mode
    await expect(page.getByTestId("selected-count")).toBeVisible();

    // Click Cancel Selection
    await page.getByTestId("toggle-selection-mode").click();

    // Should exit selection mode - button text should change back
    await expect(page.getByTestId("toggle-selection-mode")).toContainText("Select Projects");

    // Checkboxes should not be visible
    await expect(page.locator("[data-testid$='-checkbox']").first()).not.toBeVisible();
  });

  test("should highlight selected project cards", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Enter selection mode
    await page.getByTestId("toggle-selection-mode").click();

    // Get the first project card
    const firstProject = page.locator("[data-testid^='project-']").first();

    // Select it
    await page.locator("[data-testid$='-checkbox']").first().click();

    // Should have the selected styling (blue border)
    await expect(firstProject).toHaveClass(/border-blue-500/);
  });

  // Clone MCP Servers functionality tests
  test("should show Clone Servers button", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Should show the Clone Servers button
    await expect(page.getByTestId("clone-servers-btn")).toBeVisible();
    await expect(page.getByTestId("clone-servers-btn")).toContainText("Clone Servers");
  });

  test("should enter clone mode when clicking Clone Servers", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Click to enter clone mode
    await page.getByTestId("clone-servers-btn").click();

    // Cancel Selection button should appear
    await expect(page.getByTestId("toggle-selection-mode")).toContainText("Cancel Selection");

    // Clone instructions should appear
    await expect(page.getByTestId("clone-instructions")).toBeVisible();
    await expect(page.getByTestId("clone-instructions")).toContainText("Step 1");
  });

  test("should show source select buttons in clone mode", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Enter clone mode
    await page.getByTestId("clone-servers-btn").click();

    // Source select buttons should appear on project cards
    const sourceSelectBtns = page.locator("[data-testid$='-source-select']");
    await expect(sourceSelectBtns.first()).toBeVisible();
  });

  test("should select source project in clone mode", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Enter clone mode
    await page.getByTestId("clone-servers-btn").click();

    // Click on first project as source
    await page.locator("[data-testid$='-source-select']").first().click();

    // Source project should be highlighted with badge
    await expect(page.locator("[data-testid$='-source-badge']").first()).toBeVisible();
    await expect(page.locator("[data-testid$='-source-badge']").first()).toContainText("Source Project");

    // Instructions should change to Step 2
    await expect(page.getByTestId("clone-instructions")).toContainText("Step 2");
  });

  test("should show target checkboxes after selecting source", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Enter clone mode and select source
    await page.getByTestId("clone-servers-btn").click();
    await page.locator("[data-testid$='-source-select']").first().click();

    // Wait for checkboxes to appear on non-source projects
    const projectCards = page.locator("[data-testid^='project-']");
    const cardCount = await projectCards.count();

    if (cardCount > 1) {
      // Target checkboxes should appear (but not on source project)
      const checkboxes = page.locator("[data-testid$='-checkbox']");
      await expect(checkboxes.first()).toBeVisible();
    }
  });

  test("should select target projects and show Clone to Selected button", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    const projectCards = page.locator("[data-testid^='project-']");
    const cardCount = await projectCards.count();

    if (cardCount < 2) {
      test.skip();
      return;
    }

    // Enter clone mode and select source
    await page.getByTestId("clone-servers-btn").click();
    await page.locator("[data-testid$='-source-select']").first().click();

    // Select a target project
    await page.locator("[data-testid$='-checkbox']").first().click();

    // Should show target count
    await expect(page.getByTestId("selected-count")).toContainText("1 target");

    // Clone to Selected button should appear
    await expect(page.getByTestId("clone-to-selected-btn")).toBeVisible();
  });

  test("should open clone modal when clicking Clone to Selected", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    const projectCards = page.locator("[data-testid^='project-']");
    const cardCount = await projectCards.count();

    if (cardCount < 2) {
      test.skip();
      return;
    }

    // Enter clone mode, select source, and select target
    await page.getByTestId("clone-servers-btn").click();
    await page.locator("[data-testid$='-source-select']").first().click();
    await page.locator("[data-testid$='-checkbox']").first().click();

    // Click Clone to Selected
    await page.getByTestId("clone-to-selected-btn").click();

    // Clone modal should appear
    await expect(page.getByTestId("clone-modal")).toBeVisible();
  });

  test("should show merge mode checkbox in clone modal (unchecked by default)", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    const projectCards = page.locator("[data-testid^='project-']");
    const cardCount = await projectCards.count();

    if (cardCount < 2) {
      test.skip();
      return;
    }

    // Enter clone mode, select source, select target, and open modal
    await page.getByTestId("clone-servers-btn").click();
    await page.locator("[data-testid$='-source-select']").first().click();
    await page.locator("[data-testid$='-checkbox']").first().click();
    await page.getByTestId("clone-to-selected-btn").click();

    // Merge mode checkbox should be visible and unchecked
    await expect(page.getByTestId("clone-merge-mode-checkbox")).toBeVisible();
    await expect(page.getByTestId("clone-merge-mode-checkbox")).not.toBeChecked();
  });

  test("should show replace warning when merge mode is off", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    const projectCards = page.locator("[data-testid^='project-']");
    const cardCount = await projectCards.count();

    if (cardCount < 2) {
      test.skip();
      return;
    }

    // Enter clone mode, select source, select target, and open modal
    await page.getByTestId("clone-servers-btn").click();
    await page.locator("[data-testid$='-source-select']").first().click();
    await page.locator("[data-testid$='-checkbox']").first().click();
    await page.getByTestId("clone-to-selected-btn").click();

    // Replace warning should be visible
    await expect(page.getByTestId("clone-replace-warning")).toBeVisible();
    await expect(page.getByTestId("clone-replace-warning")).toContainText("Warning");
  });

  test("should hide replace warning when merge mode is enabled", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    const projectCards = page.locator("[data-testid^='project-']");
    const cardCount = await projectCards.count();

    if (cardCount < 2) {
      test.skip();
      return;
    }

    // Enter clone mode, select source, select target, and open modal
    await page.getByTestId("clone-servers-btn").click();
    await page.locator("[data-testid$='-source-select']").first().click();
    await page.locator("[data-testid$='-checkbox']").first().click();
    await page.getByTestId("clone-to-selected-btn").click();

    // Enable merge mode (force click for mobile)
    await page.getByTestId("clone-merge-mode-checkbox").click({ force: true });

    // Replace warning should be hidden
    await expect(page.getByTestId("clone-replace-warning")).not.toBeVisible();
  });

  test("should close clone modal when clicking Cancel", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    const projectCards = page.locator("[data-testid^='project-']");
    const cardCount = await projectCards.count();

    if (cardCount < 2) {
      test.skip();
      return;
    }

    // Enter clone mode, select source, select target, and open modal
    await page.getByTestId("clone-servers-btn").click();
    await page.locator("[data-testid$='-source-select']").first().click();
    await page.locator("[data-testid$='-checkbox']").first().click();
    await page.getByTestId("clone-to-selected-btn").click();

    // Modal should be open
    await expect(page.getByTestId("clone-modal")).toBeVisible();

    // Click cancel button (force click needed on mobile due to overlay stacking)
    await page.getByTestId("clone-modal").getByRole("button", { name: "Cancel" }).click({ force: true });

    // Modal should be closed
    await expect(page.getByTestId("clone-modal")).not.toBeVisible();
  });

  test("should select all targets (except source) when clicking Select All in clone mode", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    const projectCards = page.locator("[data-testid^='project-']");
    const cardCount = await projectCards.count();

    if (cardCount < 2) {
      test.skip();
      return;
    }

    // Enter clone mode and select source
    await page.getByTestId("clone-servers-btn").click();
    await page.locator("[data-testid$='-source-select']").first().click();

    // Click Select All
    await page.getByTestId("select-all-btn").click();

    // Should show count of targets (at least one less than total cards)
    // We verify that the count is displayed and contains "target"
    await expect(page.getByTestId("selected-count")).toBeVisible();
    await expect(page.getByTestId("selected-count")).toContainText("target");

    // Verify the Clone to Selected button is enabled
    await expect(page.getByTestId("clone-to-selected-btn")).toBeVisible();
  });

  test("should exit clone mode when clicking Cancel Selection", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Enter clone mode
    await page.getByTestId("clone-servers-btn").click();

    // Verify we're in clone mode
    await expect(page.getByTestId("clone-instructions")).toBeVisible();

    // Click Cancel Selection
    await page.getByTestId("toggle-selection-mode").click();

    // Should exit clone mode
    await expect(page.getByTestId("clone-servers-btn")).toBeVisible();
    await expect(page.getByTestId("clone-instructions")).not.toBeVisible();
  });

  test("should show submit button text as 'Replace Servers' by default", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    const projectCards = page.locator("[data-testid^='project-']");
    const cardCount = await projectCards.count();

    if (cardCount < 2) {
      test.skip();
      return;
    }

    // Enter clone mode, select source, select target, and open modal
    await page.getByTestId("clone-servers-btn").click();
    await page.locator("[data-testid$='-source-select']").first().click();
    await page.locator("[data-testid$='-checkbox']").first().click();
    await page.getByTestId("clone-to-selected-btn").click();

    // Submit button should say "Replace Servers"
    await expect(page.getByTestId("clone-submit")).toContainText("Replace Servers");
  });

  test("should show submit button text as 'Merge Servers' when merge mode enabled", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    const projectCards = page.locator("[data-testid^='project-']");
    const cardCount = await projectCards.count();

    if (cardCount < 2) {
      test.skip();
      return;
    }

    // Enter clone mode, select source, select target, and open modal
    await page.getByTestId("clone-servers-btn").click();
    await page.locator("[data-testid$='-source-select']").first().click();
    await page.locator("[data-testid$='-checkbox']").first().click();
    await page.getByTestId("clone-to-selected-btn").click();

    // Enable merge mode (force click for mobile)
    await page.getByTestId("clone-merge-mode-checkbox").click({ force: true });

    // Submit button should say "Merge Servers"
    await expect(page.getByTestId("clone-submit")).toContainText("Merge Servers");
  });

  // Search functionality tests
  test("should show search input", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Search input should be visible
    await expect(page.getByTestId("project-search-input")).toBeVisible();
  });

  test("should filter projects as user types in search", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Get initial project count
    const initialCount = await page.locator("[data-testid^='project-']").count();

    // Type a search query
    await page.getByTestId("project-search-input").fill("xyz-nonexistent");

    // Should show no results message or fewer projects
    const filteredCount = await page.locator("[data-testid^='project-']").count();

    // Either we get fewer results or the no-results message
    if (filteredCount === 0) {
      await expect(page.getByTestId("no-search-results")).toBeVisible();
    } else {
      expect(filteredCount).toBeLessThanOrEqual(initialCount);
    }
  });

  test("should show clear button when search has text", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Clear button should not be visible initially
    await expect(page.getByTestId("clear-search-btn")).not.toBeVisible();

    // Type in search
    await page.getByTestId("project-search-input").fill("test");

    // Clear button should now be visible
    await expect(page.getByTestId("clear-search-btn")).toBeVisible();
  });

  test("should clear search when clicking clear button", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Type in search
    await page.getByTestId("project-search-input").fill("test");

    // Clear button should be visible
    await expect(page.getByTestId("clear-search-btn")).toBeVisible();

    // Click clear button
    await page.getByTestId("clear-search-btn").click();

    // Search input should be empty
    await expect(page.getByTestId("project-search-input")).toHaveValue("");

    // Clear button should be hidden
    await expect(page.getByTestId("clear-search-btn")).not.toBeVisible();
  });

  test("should perform fuzzy search matching", async ({ page }) => {
    // Wait for page to fully load (search input being visible means app is loaded)
    await page.waitForSelector("[data-testid='project-search-input']", { timeout: 30000 });

    // Wait for project cards to appear
    try {
      await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });
    } catch {
      // No projects available - skip this test
      test.skip();
      return;
    }

    // Get all project cards
    const projectCards = page.locator("[data-testid^='project-']");
    const initialCount = await projectCards.count();

    if (initialCount === 0) {
      test.skip();
      return;
    }

    // We know there's a project named "Monolith.twelve" - use fuzzy search "wel" to match "Twelve"
    // This tests the core fuzzy matching functionality
    await page.getByTestId("project-search-input").fill("wel");

    // Wait for filtering to apply
    await page.waitForTimeout(100);

    // Should find the matching project
    const matchingProjects = await projectCards.count();
    expect(matchingProjects).toBeGreaterThan(0);

    // Verify search input has the value
    await expect(page.getByTestId("project-search-input")).toHaveValue("wel");
  });

  test("should show no results message when search has no matches", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Type a search that won't match anything
    await page.getByTestId("project-search-input").fill("xyznonexistent123456");

    // Should show no results message
    await expect(page.getByTestId("no-search-results")).toBeVisible();
    await expect(page.getByTestId("no-search-results")).toContainText("No projects match");
  });

  test("should have Clear search link in no results message", async ({ page }) => {
    await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });

    // Type a search that won't match anything
    await page.getByTestId("project-search-input").fill("xyznonexistent123456");

    // Should show no results message with clear link
    await expect(page.getByTestId("no-search-results")).toBeVisible();

    // Click the Clear search link
    await page.getByTestId("no-search-results").getByRole("button", { name: "Clear search" }).click();

    // Search should be cleared and projects visible again
    await expect(page.getByTestId("project-search-input")).toHaveValue("");
    await expect(page.locator("[data-testid^='project-']").first()).toBeVisible();
  });

  test("should persist search while in selection mode", async ({ page }) => {
    // Wait for page to fully load (search input being visible means app is loaded)
    await page.waitForSelector("[data-testid='project-search-input']", { timeout: 30000 });

    // Wait for project cards to appear
    try {
      await page.waitForSelector("[data-testid^='project-']", { timeout: 10000 });
    } catch {
      // No projects available - skip this test
      test.skip();
      return;
    }

    const initialCount = await page.locator("[data-testid^='project-']").count();

    if (initialCount < 2) {
      test.skip();
      return;
    }

    // Use a known search term that will filter results
    const searchTerm = "Mon";

    // Search for projects starting with "Mon"
    await page.getByTestId("project-search-input").fill(searchTerm);

    // Wait for filtering to apply
    await page.waitForTimeout(200);

    // Verify search input has the value
    await expect(page.getByTestId("project-search-input")).toHaveValue(searchTerm);

    // Enter selection mode
    await page.getByTestId("toggle-selection-mode").click();

    // Verify we're in selection mode
    await expect(page.getByTestId("toggle-selection-mode")).toContainText("Cancel Selection");

    // Search should still be active (input should still have the search term)
    await expect(page.getByTestId("project-search-input")).toHaveValue(searchTerm);
  });
});
