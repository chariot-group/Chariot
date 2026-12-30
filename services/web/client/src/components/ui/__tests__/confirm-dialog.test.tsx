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

const enter = (inTextField = false) => ({
  key: "Enter",
  target: { closest: () => (inTextField ? {} : null) },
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

  it("ignores Enter in a text field, and on a dialog with its own trigger", () => {
    render({ open: true, onOpenChange, onConfirm });
    captured.content!.onKeyDown(enter(true));
    render({ onConfirm, children: <button /> });
    captured.content!.onKeyDown(enter());
    expect(onConfirm).not.toHaveBeenCalled();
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
