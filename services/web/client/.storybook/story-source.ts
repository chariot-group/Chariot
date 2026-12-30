/** Kebab-case id Storybook derives from a story export name (`LoadingWithAvatar` → `loading-with-avatar`). */
function exportId(name: string) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .toLowerCase();
}

/**
 * Code shown for a story: the story file without the Storybook boilerplate (imports and demo components),
 * followed by the export of that story only. Read from the file, so it cannot drift from what is rendered.
 */
export function storySource(file: string, storyId: string) {
  const cleaned = file
    .replace(/^import type \{[^}]*\} from "@storybook\/nextjs-vite";\n/m, "")
    .replace(/(\/\*\*(?:(?!\*\/)[\s\S])*\*\/\n)?const meta\b[\s\S]*?type Story = StoryObj<typeof meta>;\n/, "")
    .replace(/: Story = /g, " = ");

  const [head, ...exports] = cleaned.split(/^(?=export const )/m);
  const own = exports.filter((block) => exportId(block.match(/^export const (\w+)/)![1]) === storyId.split("--")[1]);

  return `${head.trim()}\n\n${(own.length > 0 ? own : exports).join("").trim()}\n`;
}

const baseName = (path: string) => path.slice(path.lastIndexOf("/") + 1);

/** `storySource` of the story file named `path` among `files`; `fallback` when that file is unknown. */
export function shownCode(files: Record<string, string>, path: string | undefined, storyId: string, fallback: string) {
  const entry = Object.entries(files).find(([file]) => path && baseName(file) === baseName(path));
  return entry ? storySource(entry[1], storyId) : fallback;
}
