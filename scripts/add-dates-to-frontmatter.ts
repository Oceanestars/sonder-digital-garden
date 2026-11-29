#!/usr/bin/env node
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import matter from "gray-matter";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONTENT_DIR = path.join(__dirname, "..", "content");
const DRY_RUN = process.argv.includes("--dry-run");

interface FileDates {
  created: Date;
  modified: Date;
}

/**
 * Retrieves the creation and modification dates for a file.
 * @param filePath - Absolute path to the file
 * @returns Object containing created and modified dates
 */
function getFileDates(filePath: string): FileDates {
  const stats = fs.statSync(filePath);
  return {
    created: stats.birthtime,
    modified: stats.mtime,
  };
}

/**
 * Formats a Date object as an ISO 8601 string for frontmatter.
 * @param date - Date to format
 * @returns ISO 8601 formatted date string
 */
function formatDateForFrontmatter(date: Date): string {
  return date.toISOString();
}

/**
 * Processes a markdown file to add created and modified dates to its frontmatter.
 * Skips files that already have both dates. In dry-run mode, only logs intended changes.
 * @param filePath - Absolute path to the markdown file
 * @returns Object indicating whether the file was updated and any error message
 */
function processFile(filePath: string): { updated: boolean; error?: string } {
  try {
    const content = fs.readFileSync(filePath, "utf8");
    const { data: frontmatter, content: body } = matter(content);

    // Skip if dates already exist
    if (frontmatter.created && frontmatter.modified) {
      console.log(`⏭️  Skipped (already has dates): ${path.basename(filePath)}`);
      return { updated: false };
    }

    const dates = getFileDates(filePath);

    // Only add dates if they're missing
    if (!frontmatter.created) {
      frontmatter.created = formatDateForFrontmatter(dates.created);
    }
    if (!frontmatter.modified) {
      frontmatter.modified = formatDateForFrontmatter(dates.modified);
    }

    const newContent = matter.stringify(body, frontmatter);

    if (DRY_RUN) {
      console.log(`🔍 Would update: ${path.basename(filePath)}`);
      console.log(`   Created: ${frontmatter.created}`);
      console.log(`   Modified: ${frontmatter.modified}`);
    } else {
      fs.writeFileSync(filePath, newContent, "utf8");
      console.log(`✅ Updated: ${path.basename(filePath)}`);
    }

    return { updated: true };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    console.error(`❌ Error processing ${path.basename(filePath)}: ${error}`);
    return { updated: false, error };
  }
}

/**
 * Recursively walks a directory tree and collects paths to all markdown files.
 * Skips hidden directories (starting with .) and node_modules.
 * @param dir - Directory to walk
 * @param files - Accumulator array for file paths (used internally for recursion)
 * @returns Array of absolute paths to markdown files
 */
function walkDirectory(dir: string, files: string[] = []): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    // Skip hidden directories and common exclusions
    if (entry.name.startsWith(".") || entry.name === "node_modules") {
      continue;
    }

    if (entry.isDirectory()) {
      walkDirectory(fullPath, files);
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      files.push(fullPath);
    }
  }

  return files;
}

/**
 * Main entry point for the script.
 * Finds all markdown files in the content directory and adds creation/modification dates
 * to their frontmatter. Supports --dry-run flag to preview changes without modifying files.
 */
function main() {
  if (!fs.existsSync(CONTENT_DIR)) {
    console.error(`❌ Content directory not found: ${CONTENT_DIR}`);
    console.error(`   Make sure the symlink is set up correctly.`);
    process.exit(1);
  }

  console.log(
    DRY_RUN
      ? "🔍 DRY RUN MODE - No files will be modified\n"
      : "📝 Adding dates to frontmatter...\n"
  );

  const files = walkDirectory(CONTENT_DIR);

  console.log(`Found ${files.length} markdown files\n`);

  if (files.length === 0) {
    console.log("No markdown files found. Exiting.");
    process.exit(0);
  }

  let updated = 0;
  let skipped = 0;
  let errors = 0;

  for (const file of files) {
    const result = processFile(file);
    if (result.error) {
      errors++;
    } else if (result.updated) {
      updated++;
    } else {
      skipped++;
    }
  }

  console.log(`\n📊 Summary:`);
  console.log(`   Would update: ${updated}` + (DRY_RUN ? "" : " (updated)"));
  console.log(`   Skipped: ${skipped}`);
  if (errors > 0) {
    console.log(`   Errors: ${errors}`);
  }

  if (DRY_RUN) {
    console.log(`\n💡 Run without --dry-run to apply changes`);
  }
}

main();
