import { DeathSavePip, MasteryIcon } from "@/components/character/StatIcons";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

const render = (node: React.ReactElement) => renderToStaticMarkup(node);

describe("StatIcons (theme-aware pips)", () => {
  it("nominal: proficiency takes the domain color token, red on the Battle accent", () => {
    expect(render(<MasteryIcon level={2} accentColor="blue" />)).toContain("text-blue");
    expect(render(<MasteryIcon level={2} accentColor="red" />)).toContain("text-red");
  });

  it("edge: no mastery is a neutral ring and expert draws two shapes", () => {
    const none = render(<MasteryIcon level={0} accentColor="blue" />);
    expect(none).toContain("text-white");
    expect(none.match(/<path/g)).toHaveLength(1);
    expect(render(<MasteryIcon level={3} accentColor="blue" />).match(/<path/g)).toHaveLength(2);
  });

  it("guard: pips are decorative, use currentColor and keep the requested size", () => {
    const html = render(<DeathSavePip checked={false} size={14} />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('fill="currentColor"');
    expect(html).toContain('width="14"');
    expect(html).toContain("white");
    expect(render(<DeathSavePip checked />)).toContain("text-red");
  });
});
