import { describe, it, expect } from "vitest"; // Missing imports
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest"; // Important for ".toBeInTheDocument()"
import { TruncatedTitle } from "./TruncatedTitle";
import { TooltipProvider } from "./ui/tooltip";

describe("TruncatedTitle", () => {
  it("renders the provided text", () => {
    render(
      <TooltipProvider>
        <TruncatedTitle text="Support Ticket #123" />
      </TooltipProvider>,
    );

    expect(screen.getByText("Support Ticket #123")).toBeInTheDocument();
  });
});
