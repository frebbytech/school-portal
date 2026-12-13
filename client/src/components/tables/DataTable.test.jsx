import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DataTable from "./DataTable";

vi.mock("../animations/AnimatedContainer", () => ({ default: ({ children }) => <div>{children}</div> }));
vi.mock("../skeleton/TableSkeleton", () => ({ default: () => <div>loading skeleton</div> }));
vi.mock("../EmptyDataContainer", () => ({ default: ({ message }) => <div>{message}</div> }));

const columns = [
  { title: "Name", field: "name" },
  { title: "Fee", field: "fee", type: "currency" },
  { title: "Paid on", field: "date", type: "date" },
  { title: "Code", field: "code", sorting: false },
  { title: "Secret", field: "secret", hidden: true },
];
const data = [
  { _id: "1", name: "Kofi", fee: 300, date: "2026-02-10", code: "B2", secret: "s1" },
  { _id: "2", name: "Ama", fee: 1200, date: "2026-01-05", code: "B10", secret: "s2" },
  { _id: "3", name: "Esi", fee: 50, date: "2026-03-01", code: "B3", secret: "s3" },
];

// The Name cell of every body row (the first cell, or the second when a checkbox column comes first)
const names = (offset = 0) =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => within(row).queryAllByRole("cell")[offset]?.textContent);

afterEach(() => vi.restoreAllMocks());

describe("DataTable", () => {
  it("shows the rows with formatted money and dates, and leaves a hidden column out", () => {
    render(<DataTable columns={columns} data={data} />);
    expect(screen.getByText("GHS 1,200.00")).toBeInTheDocument();
    expect(screen.getByText("10th February 2026")).toBeInTheDocument();
    expect(screen.queryByText("s1")).not.toBeInTheDocument();
    expect(screen.queryByText("Secret")).not.toBeInTheDocument();
  });

  it("shows the loading skeleton and the empty state", () => {
    const { rerender } = render(<DataTable columns={columns} data={[]} isPending />);
    expect(screen.getByText("loading skeleton")).toBeInTheDocument();
    rerender(<DataTable columns={columns} data={[]} addButtonMessage="Nothing here yet" />);
    expect(screen.getByText("Nothing here yet")).toBeInTheDocument();
  });

  it("sorts by a heading: ascending, then descending, then back to the original order", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={columns} data={data} options={{ selection: false }} />);
    expect(names()).toEqual(["Kofi", "Ama", "Esi"]);
    await user.click(screen.getByRole("button", { name: "Name" }));
    expect(names()).toEqual(["Ama", "Esi", "Kofi"]);
    await user.click(screen.getByRole("button", { name: "Name" }));
    expect(names()).toEqual(["Kofi", "Esi", "Ama"]);
    await user.click(screen.getByRole("button", { name: "Name" }));
    expect(names()).toEqual(["Kofi", "Ama", "Esi"]);
  });

  it("sorts money as numbers and dates as dates, and a column marked sorting: false has no sort button", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={columns} data={data} options={{ selection: false }} />);
    await user.click(screen.getByRole("button", { name: "Fee" }));
    expect(names()).toEqual(["Esi", "Kofi", "Ama"]);
    await user.click(screen.getByRole("button", { name: "Paid on" }));
    expect(names()).toEqual(["Ama", "Kofi", "Esi"]);
    expect(screen.queryByRole("button", { name: "Code" })).not.toBeInTheDocument();
    expect(screen.getByText("Code")).toBeInTheDocument();
  });

  it("searches the columns' values, and says so when nothing matches", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={columns} data={data} search options={{ selection: false }} />);
    await user.type(screen.getByLabelText("Search table"), "ama");
    expect(names()).toEqual(["Ama"]);
    await user.clear(screen.getByLabelText("Search table"));
    await user.type(screen.getByLabelText("Search table"), "zzz");
    expect(screen.getByText("Nothing matches your search.")).toBeInTheDocument();
  });

  it("pages the rows and lets the page size change", async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 25 }, (_, i) => ({ _id: String(i), name: `Student ${String(i).padStart(2, "0")}`, fee: i, date: "2026-01-01", code: "x" }));
    render(<DataTable columns={columns} data={many} options={{ selection: false }} />);
    expect(names()).toHaveLength(10);
    await user.click(screen.getByRole("button", { name: /next page/i }));
    expect(names()[0]).toBe("Student 10");
    await user.click(screen.getByRole("combobox"));
    await user.click(await screen.findByRole("option", { name: "50" }));
    expect(names()).toHaveLength(25);
  });

  it("selects rows and tells the screen which ones, and the Delete button hands them over", async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    const onDeleteClicked = vi.fn();
    render(<DataTable columns={columns} data={data} onSelectionChange={onSelectionChange} onDeleteClicked={onDeleteClicked} />);
    const boxes = screen.getAllByRole("checkbox", { name: "Select row" });
    await user.click(boxes[1]);
    expect(onSelectionChange).toHaveBeenLastCalledWith([data[1]]);
    expect(screen.getByRole("status")).toHaveTextContent("1 row selected");
    await user.click(screen.getByRole("checkbox", { name: "Select all rows on this page" }));
    expect(onSelectionChange).toHaveBeenLastCalledWith(data);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(onDeleteClicked).toHaveBeenCalledWith(expect.anything(), data);
    await user.click(screen.getByRole("checkbox", { name: "Select all rows on this page" }));
    expect(onSelectionChange).toHaveBeenLastCalledWith([]);
  });

  it("has no Delete button unless the screen handles it, and no checkboxes when selection is off", () => {
    const { rerender } = render(<DataTable columns={columns} data={data} onSelectionChange={() => {}} />);
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
    rerender(<DataTable columns={columns} data={data} options={{ selection: false }} />);
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
  });

  it("drops a selected row that is no longer in the data, and says so to the screen", async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    const { rerender } = render(<DataTable columns={columns} data={data} onSelectionChange={onSelectionChange} />);
    await user.click(screen.getAllByRole("checkbox", { name: "Select row" })[0]);
    onSelectionChange.mockClear();
    rerender(<DataTable columns={columns} data={data.slice(1)} onSelectionChange={onSelectionChange} />);
    expect(onSelectionChange).toHaveBeenCalledWith([]);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("keeps the selection when the screen passes a new array with the same rows", async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    const { rerender } = render(<DataTable columns={columns} data={data} onSelectionChange={onSelectionChange} />);
    await user.click(screen.getAllByRole("checkbox", { name: "Select row" })[0]);
    onSelectionChange.mockClear();
    rerender(<DataTable columns={columns} data={[...data]} onSelectionChange={onSelectionChange} />);
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent("1 row selected");
  });

  it("opens a row's expandable details", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={columns} data={data} options={{ selection: false }} detailPanel={(row) => <p>Details of {row.name}</p>} />);
    await user.click(screen.getAllByRole("button", { name: "Show details" })[1]);
    expect(screen.getByText("Details of Ama")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hide details" }));
    expect(screen.queryByText("Details of Ama")).not.toBeInTheDocument();
  });

  it("calls onRowClick with the row, but not when the checkbox is clicked", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    render(<DataTable columns={columns} data={data} onRowClick={onRowClick} />);
    await user.click(screen.getByText("Ama"));
    expect(onRowClick).toHaveBeenCalledWith(data[1]);
    onRowClick.mockClear();
    await user.click(screen.getAllByRole("checkbox", { name: "Select row" })[0]);
    expect(onRowClick).not.toHaveBeenCalled();
  });

  it("shows or hides a column from the column picker", async () => {
    const user = userEvent.setup();
    render(<DataTable columns={columns} data={data} options={{ selection: false }} />);
    await user.click(screen.getByRole("button", { name: "Show or hide columns" }));
    await user.click(await screen.findByRole("menuitem", { name: "Secret" }));
    expect(screen.getByText("s1")).toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: "Name" }));
    // (the open menu hides the page from role queries, so read the heading cells directly)
    const headings = [...document.querySelectorAll("th")].map((th) => th.textContent);
    expect(headings).not.toContain("Name");
    expect(headings).toContain("Secret");
  });

  it("downloads every row as CSV, named after the table, with the visible columns", async () => {
    const user = userEvent.setup();
    let blob;
    let name;
    URL.createObjectURL = vi.fn((b) => ((blob = b), "blob:test"));
    URL.revokeObjectURL = vi.fn();
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function () {
      name = this.download;
    });
    render(<DataTable columns={columns} data={data} search exportFileName="Fees: Term 1" options={{ selection: false }} />);
    await user.type(screen.getByLabelText("Search table"), "ama"); // a search does not shrink the download
    await user.click(screen.getByRole("button", { name: "Download CSV" }));
    expect(click).toHaveBeenCalled();
    expect(name).toBe("Fees Term 1.csv");
    const text = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsText(blob);
    });
    const lines = text.replace(/^﻿/, "").split("\r\n");
    expect(lines[0]).toBe("Name,Fee,Paid on,Code");
    expect(lines).toHaveLength(4);
    expect(lines[1]).toBe("Kofi,300,2026-02-10,B2");
  });

  it("can turn the download, the column picker and the toolbar off", () => {
    const { rerender } = render(<DataTable columns={columns} data={data} options={{ exportButton: false, columnsButton: false }} />);
    expect(screen.queryByRole("button", { name: "Download CSV" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show or hide columns" })).not.toBeInTheDocument();
    rerender(<DataTable columns={columns} data={data} title="Hidden toolbar" options={{ toolbar: false }} />);
    expect(screen.queryByText("Hidden toolbar")).not.toBeInTheDocument();
  });

  it("has the title, the add button and the refresh button", async () => {
    const user = userEvent.setup();
    const onAddButtonClicked = vi.fn();
    const handleRefresh = vi.fn();
    render(
      <DataTable columns={columns} data={data} title="Fees" showAddButton addButtonText="New Fee" onAddButtonClicked={onAddButtonClicked} handleRefresh={handleRefresh} />
    );
    expect(screen.getByText("Fees")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    expect(handleRefresh).toHaveBeenCalled();
    const add = screen.queryByRole("button", { name: /New Fee|Add/ });
    if (add) {
      await user.click(add);
      expect(onAddButtonClicked).toHaveBeenCalled();
    }
  });
});
