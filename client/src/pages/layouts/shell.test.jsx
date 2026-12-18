import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

const auth = vi.hoisted(() => ({ value: {} }));
vi.mock("@/hooks/useAuth", () => ({ useAuth: () => auth.value }));

import ThemeProvider from "@shared/theme/index.jsx";
import ColorModeToggle from "@shared/components/toggles/ColorModeToggle";
import Sidebar from "./Sidebar";
import MiniSidebar from "./MiniSidebar";
import SidebarNav from "./SidebarNav";
import NavSearch from "./NavSearch";
import { buildNav } from "./navConfig";

const ALL = ["Departments & Houses", "School Fees", "Data Imports", "Messages", "Events", "Announcements", "Users", "Notes Board"];
const sections = buildNav({ role: "administrator", permissions: ALL });

const Where = () => <p data-testid="where">{useLocation().pathname}</p>;

const renderAt = (ui, route = "/") =>
  render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[route]}>
        {ui}
        <Where />
      </MemoryRouter>
    </ThemeProvider>
  );

beforeEach(() => {
  auth.value = {
    user: { role: "administrator" },
    school_info: { name: "Nana Educational Complex", permissions: ALL },
    logOutUser: vi.fn(),
  };
});

describe("sidebar menu", () => {
  it("lists the sections and marks the current page", () => {
    renderAt(<SidebarNav sections={sections} />, "/session");
    const nav = screen.getByRole("navigation", { name: "Main menu" });
    expect(within(nav).getByRole("heading", { name: "School" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Sessions" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Levels" })).not.toHaveAttribute("aria-current");
  });

  it("opens a group on click, and starts open when you are inside it", async () => {
    const user = userEvent.setup();
    const first = renderAt(<SidebarNav sections={sections} />, "/");
    const group = screen.getByRole("button", { name: /Students/ });
    expect(group).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "All Students" })).not.toBeInTheDocument();
    await user.click(group);
    expect(group).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "All Students" })).toBeInTheDocument();
    first.unmount();

    renderAt(<SidebarNav sections={sections} />, "/student/view");
    expect(screen.getByRole("button", { name: /Students/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "All Students" })).toHaveAttribute("aria-current", "page");
  });

  it("keeps every link nameable when collapsed to icons", () => {
    renderAt(<SidebarNav sections={sections} collapsed />);
    expect(screen.queryByRole("heading", { name: "School" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sessions" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Students" })).toBeInTheDocument();
  });

  it("tells the drawer to close when a page is chosen", async () => {
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    renderAt(<SidebarNav sections={sections} onNavigate={onNavigate} />);
    await user.click(screen.getByRole("link", { name: "Levels" }));
    expect(onNavigate).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("where")).toHaveTextContent("/level");
  });

  it("leaves out entries for modules the school has not switched on", () => {
    renderAt(<SidebarNav sections={buildNav({ role: "administrator", permissions: [] })} />);
    expect(screen.queryByRole("link", { name: "Messages" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /School Fees/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sessions" })).toBeInTheDocument();
  });
});

describe("desktop sidebar", () => {
  it("shows the school, collapses to a rail and logs out", async () => {
    const user = userEvent.setup();
    renderAt(<Sidebar />);
    expect(screen.getByText("Nana Educational Complex")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(screen.queryByText("Nana Educational Complex")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Log out" }));
    expect(auth.value.logOutUser).toHaveBeenCalledTimes(1);
  });
});

describe("phone menu", () => {
  it("closes after choosing a page", async () => {
    const user = userEvent.setup();
    const setOpen = vi.fn();
    renderAt(<MiniSidebar open setOpen={setOpen} />);
    await user.click(screen.getByRole("link", { name: "Promotion" }));
    expect(setOpen).toHaveBeenCalledWith(false);
    expect(screen.getByTestId("where")).toHaveTextContent("/promotion");
  });

  it("has a close button", async () => {
    const user = userEvent.setup();
    const setOpen = vi.fn();
    renderAt(<MiniSidebar open setOpen={setOpen} />);
    await user.click(screen.getByRole("button", { name: "Close menu" }));
    expect(setOpen).toHaveBeenCalledWith(false);
  });
});

describe("page search", () => {
  const renderSearch = (onClose = vi.fn()) => {
    renderAt(
      <Routes>
        <Route path="*" element={<NavSearch open onClose={onClose} sections={sections} />} />
      </Routes>
    );
    return onClose;
  };

  it("filters as you type and opens the chosen page with Enter", async () => {
    const user = userEvent.setup();
    const onClose = renderSearch();
    const box = screen.getByRole("combobox", { name: "Search pages" });
    await user.type(box, "fee pay");
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent("School Fees › Make Payments");
    expect(box).toHaveAttribute("aria-activedescendant", options[0].id);
    await user.keyboard("{Enter}");
    expect(onClose).toHaveBeenCalled();
    expect(screen.getByTestId("where")).toHaveTextContent("/fee/payment");
  });

  it("moves with the arrow keys", async () => {
    const user = userEvent.setup();
    renderSearch();
    const options = () => screen.getAllByRole("option");
    expect(options()[0]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown}");
    expect(options()[1]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(options().at(-1)).toHaveAttribute("aria-selected", "true");
  });

  it("opens a page when it is clicked", async () => {
    const user = userEvent.setup();
    renderSearch();
    await user.click(screen.getByRole("option", { name: /Promotion/ }));
    expect(screen.getByTestId("where")).toHaveTextContent("/promotion");
  });

  it("says when nothing matches", async () => {
    const user = userEvent.setup();
    renderSearch();
    await user.type(screen.getByRole("combobox", { name: "Search pages" }), "zzzz");
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(screen.getByRole("status")).toHaveTextContent("No pages match");
  });

  it("closes with Escape", async () => {
    const user = userEvent.setup();
    const onClose = renderSearch();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});

describe("dark mode button", () => {
  it("switches the theme and reports its state", async () => {
    const user = userEvent.setup();
    renderAt(<ColorModeToggle />);
    const button = screen.getByRole("button", { name: "Dark mode" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(document.documentElement.dataset.theme).toBe("dark");
    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "false");
  });
});
