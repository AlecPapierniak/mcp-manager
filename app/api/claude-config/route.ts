import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import type { ClaudeConfig } from "@/app/types";

const CLAUDE_CONFIG_PATH = path.join(
  process.env.HOME || "",
  ".claude.json"
);

export async function GET() {
  try {
    const fileContent = await fs.readFile(CLAUDE_CONFIG_PATH, "utf-8");
    const config: ClaudeConfig = JSON.parse(fileContent);
    // Ensure projects is always an object
    if (!config.projects) {
      config.projects = {};
    }
    return NextResponse.json(config);
  } catch (error) {
    console.error("Error reading claude.json:", error);
    // Return empty config with projects object instead of error
    // This handles case where file doesn't exist or is unreadable
    return NextResponse.json({ projects: {} });
  }
}

export async function PUT(request: Request) {
  try {
    const updatedConfig: ClaudeConfig = await request.json();
    await fs.writeFile(
      CLAUDE_CONFIG_PATH,
      JSON.stringify(updatedConfig, null, 2),
      "utf-8"
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error writing claude.json:", error);
    return NextResponse.json(
      { error: "Failed to write claude.json" },
      { status: 500 }
    );
  }
}
