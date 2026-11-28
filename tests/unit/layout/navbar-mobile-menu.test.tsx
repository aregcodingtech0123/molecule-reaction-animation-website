/**
 * The Navbar's mobile drawer: how it opens, and every way it closes (a link, the backdrop, a route change, back/forward).
 * Observable behaviour only. The route is the mocked `usePathname()`; a route change (a link, router.push, or the browser's
 * back/forward, which Next.js reports as a new pathname) is simulated by changing it and re-rendering. jsdom cannot perform a
 * real history navigation, so these tests prove how the component reacts to a pathname change, not the browser's history stack.
 */
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LinkMock, makeAuth, navigationMock, navState } from "../../support/mocks";

const auth = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => auth.current }));
vi.mock("next/navigation", () => navigationMock);
vi.mock("next/link", () => ({ default: LinkMock }));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
// jsdom never finishes framer-motion's exit animation, which would keep a closed drawer mounted. Only AnimatePresence is replaced
// (children mount and unmount at once); `motion.*` stays real, so the markup and every handler are the component's own.
vi.mock("framer-motion", async (importOriginal) => ({
  ...(await importOriginal<typeof import("framer-motion")>()),
  AnimatePresence: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

import { Navbar } from "@/components/layout/Navbar";
import { LanguageProvider } from "@/context/LanguageContext";
import { StudioModeProvider } from "@/context/StudioModeContext";
import { ThemeProvider } from "@/context/ThemeContext";

// A fresh element each time: re-rendering the identical element object would let React skip the render.
const tree = () => (
  <LanguageProvider>
    <ThemeProvider>
      <StudioModeProvider>
        <Navbar />
      </StudioModeProvider>
    </ThemeProvider>
  </LanguageProvider>
);

const drawer = () => screen.queryByRole("dialog", { name: "Main navigation" });
const openButton = () => screen.getByRole("button", { name: "Open menu" });
const waitForClosed = () => waitFor(() => expect(drawer()).toBeNull());

beforeEach(() => {
  auth.current = makeAuth();
  navState.pathname = "/";
});

describe("opening the mobile menu", () => {
  it("is closed at first and opens with its existing control, which then offers to close it", async () => {
    render(tree());
    expect(drawer()).toBeNull();
    expect(openButton().getAttribute("aria-expanded")).toBe("false");
    await userEvent.click(openButton());
    const panel = await screen.findByRole("dialog", { name: "Main navigation" });
    expect(panel).toBeInTheDocument();
    const toggle = screen.getAllByRole("button", { name: "Close menu" }).find((b) => b.getAttribute("aria-controls") === "mobile-nav-panel");
    expect(toggle?.getAttribute("aria-expanded")).toBe("true");
  });

  it("the same control toggles it closed again", async () => {
    render(tree());
    await userEvent.click(openButton());
    await screen.findByRole("dialog", { name: "Main navigation" });
    const toggle = screen.getAllByRole("button", { name: "Close menu" }).find((b) => b.getAttribute("aria-controls") === "mobile-nav-panel")!;
    await userEvent.click(toggle);
    await waitForClosed();
  });

  it("locks page scrolling while open and restores it when closed", async () => {
    document.body.style.overflow = "auto";
    render(tree());
    await userEvent.click(openButton());
    const panel = await screen.findByRole("dialog", { name: "Main navigation" });
    expect(document.body.style.overflow).toBe("hidden");
    await userEvent.click(within(panel).getByRole("link", { name: "Pricing" }));
    await waitForClosed();
    expect(document.body.style.overflow).toBe("auto");
  });
});

describe("closing by interaction", () => {
  it("selecting an internal link closes the menu", async () => {
    render(tree());
    await userEvent.click(openButton());
    const panel = await screen.findByRole("dialog", { name: "Main navigation" });
    await userEvent.click(within(panel).getByRole("link", { name: "Periodic Table" }));
    await waitForClosed();
  });

  it("the backdrop closes it", async () => {
    render(tree());
    await userEvent.click(openButton());
    await screen.findByRole("dialog", { name: "Main navigation" });
    const backdrop = screen.getAllByRole("button", { name: "Close menu" }).find((b) => b.getAttribute("aria-controls") === null)!;
    await userEvent.click(backdrop);
    await waitForClosed();
  });
});

describe("the Compounds link", () => {
  it("is in the mobile menu, points to /compounds, and closes the menu when chosen", async () => {
    render(tree());
    await userEvent.click(openButton());
    const panel = await screen.findByRole("dialog", { name: "Main navigation" });
    const link = within(panel).getByRole("link", { name: "Compounds" });
    expect(link.getAttribute("href")).toBe("/compounds");
    await userEvent.click(link);
    await waitForClosed();
  });

  it("is marked as the current page on /compounds", async () => {
    navState.pathname = "/compounds";
    render(tree());
    await userEvent.click(openButton());
    const panel = await screen.findByRole("dialog", { name: "Main navigation" });
    const compounds = within(panel).getByRole("link", { name: "Compounds" });
    const pricing = within(panel).getByRole("link", { name: "Pricing" });
    expect(compounds.className).not.toBe(pricing.className); // the active style differs from an inactive link
  });
});

describe("route changes", () => {
  it("a route change leaves the menu closed (navigation not started from the menu itself)", async () => {
    const view = render(tree());
    await userEvent.click(openButton());
    await screen.findByRole("dialog", { name: "Main navigation" });
    navState.pathname = "/explore";
    view.rerender(tree());
    await waitForClosed();
    expect(openButton().getAttribute("aria-expanded")).toBe("false");
  });

  it("going back to the earlier route does not reopen it, and it still opens normally afterwards", async () => {
    const view = render(tree());
    await userEvent.click(openButton());
    await screen.findByRole("dialog", { name: "Main navigation" });
    navState.pathname = "/pricing"; // forward to another page
    view.rerender(tree());
    await waitForClosed();
    navState.pathname = "/"; // browser back to where the menu was opened
    view.rerender(tree());
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(drawer()).toBeNull();
    expect(openButton().getAttribute("aria-expanded")).toBe("false");
    await userEvent.click(openButton());
    await screen.findByRole("dialog", { name: "Main navigation" });
  });

  it("a re-render on the same route does not close an open menu", async () => {
    const view = render(tree());
    await userEvent.click(openButton());
    await screen.findByRole("dialog", { name: "Main navigation" });
    view.rerender(tree());
    expect(drawer()).not.toBeNull();
  });
});

describe("desktop navigation", () => {
  it("keeps its links and is unaffected by opening, closing or route changes of the mobile menu", async () => {
    const view = render(tree());
    const desktop = () => screen.getAllByRole("navigation", { name: "Main navigation" })[0]!;
    const hrefs = () => within(desktop()).getAllByRole("link").map((a) => a.getAttribute("href"));
    const expected = ["/ai-lab", "/explore", "/atom-models", "/periodic-table", "/pricing"];
    expect(hrefs()).toEqual(expected);
    await userEvent.click(openButton());
    await screen.findByRole("dialog", { name: "Main navigation" });
    expect(hrefs()).toEqual(expected);
    navState.pathname = "/pricing";
    view.rerender(tree());
    await waitForClosed();
    expect(hrefs()).toEqual(expected);
  });
});
