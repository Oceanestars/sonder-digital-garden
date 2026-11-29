# Scripts

## add-dates-to-frontmatter.ts

Adds `created` and `modified` dates to Obsidian notes' frontmatter based on filesystem timestamps.

### Usage

**Dry run (preview changes without modifying files):**
```bash
npm run add-dates:dry
```

**Apply changes:**
```bash
npm run add-dates
```

### What it does

- Reads all `.md` files in the `content` directory
- Gets the file's creation date (`birthtime`) and modification date (`mtime`)
- Adds `created` and `modified` fields to frontmatter if they don't exist
- Skips files that already have both dates
- Formats dates as ISO 8601 strings

### Example

Before:
```markdown
---
title: My Note
---

Content here...
```

After:
```markdown
---
title: My Note
created: 2024-01-15T10:30:00.000Z
modified: 2024-11-20T14:45:00.000Z
---

Content here...
```

### Notes

- The script preserves existing dates if they're already in frontmatter
- Since `content` is a symlink to your Obsidian vault, this will modify your original notes
- The filesystem timestamps reflect when the files were created/modified on your system
- Run with `--dry-run` first to preview changes
