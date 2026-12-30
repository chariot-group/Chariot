import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmDialog, type ConfirmDialogProps } from "@/components/ui/confirm-dialog";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- props captured from the mocked primitives
type Props = Record<string, any>;
const captured: { dialog?: Props; content?: Props; buttons: Props[] } = { buttons: [] };

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/components/ui/button", () => ({
  Button: (props: Props) => {
    captured.buttons.push(props);
    return <button>{props.children}</button>;
  },
}));
vi.mock("@/components/ui/dialog", () => {
  const Pass = ({ children }: Props) => <div>{children}</div>;
  return {
    Dialog: (props: Props) => {
      captured.dialog = props;
      return <div>{props.children}</div>;
    },
    DialogContent: (props: Props) => {
      captured.content = props;
      return <div>{props.children}</div>;
    },
    DialogDescription: Pass,
    DialogFooter: Pass,
    DialogHeader: Pass,
    DialogTitle: Pass,
    DialogTrigger: Pass,
  };
});

const render = (props: Partial<ConfirmDialogProps>) => {
  captured.buttons = [];
  return renderToStaticMarkup(<ConfirmDialog title="Delete?" description="Gone" onConfirm={() => {}} {...props} />);
};

/** `on` is the tag of the focused element: `closest` matches when the selector lists it. */
const enter = (on = "div", repeat = false) => ({
  key: "Enter",
  repeat,
  target: { closest: (selector: string) => (selector.split(", ").includes(on) ? {} : null) },
  preventDefault: vi.fn(),
});

describe("FR-frontend-design — shared confirmation dialog", () => {
  const onConfirm = vi.fn();
  const onOpenChange = vi.fn();
  beforeEach(() => {
    onConfirm.mockReset();
    onOpenChange.mockReset();
  });

  it("is destructive by default, with translated labels", () => {
    const html = render({});
    expect(captured.buttons[1].variant).toBe("destructive");
    expect(html).toContain("cancel");
    expect(html).toContain("confirm");
  });

  it("leaves a controlled dialog open on confirm, and confirms with Enter", () => {
    render({ open: true, onOpenChange, onConfirm });
    captured.content!.onKeyDown(enter());
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it("opens with the focus on the confirm button", () => {
    render({ open: true });
    const event = { preventDefault: vi.fn() };
    const focus = vi.fn();
    captured.buttons[1].ref.current = { focus };
    captured.content!.onOpenAutoFocus(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(focus).toHaveBeenCalled();
  });

  it.each(["button", "input", "textarea"])("leaves Enter to a focused %s", (tag) => {
    render({ open: true, onOpenChange, onConfirm });
    const event = enter(tag);
    captured.content!.onKeyDown(event);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it("swallows a held Enter, even on the confirm button", () => {
    render({ open: true, onOpenChange, onConfirm });
    const event = enter("button", true);
    captured.content!.onKeyDown(event);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(event.preventDefault).toHaveBeenCalled();
  });

  it("blocks Enter, closing and both buttons while loading", () => {
    render({ open: true, onOpenChange, onConfirm, isLoading: true });
    captured.content!.onKeyDown(enter());
    captured.dialog!.onOpenChange(false);
    const escape = { preventDefault: vi.fn() };
    captured.content!.onEscapeKeyDown(escape);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(escape.preventDefault).toHaveBeenCalled();
    expect(captured.buttons.map((button) => button.disabled)).toEqual([true, true]);
  });
});
