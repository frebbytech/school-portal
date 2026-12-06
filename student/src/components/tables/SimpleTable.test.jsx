import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SimpleTable, { cellText } from "./SimpleTable";

const columns = [
  { field: "_id", title: "ID", hidden: true },
  { field: "term", title: "Term" },
  { field: "fees", title: "Fees", type: "currency" },
  { field: "remarks", title: "Remarks", render: (row) => `** ${row.remarks} **` },
];
const data = [
  { _id: "1", term: "Term 1", fees: 100, remarks: "ok", payment: [{ paid: 10 }] },
  { _id: "2", term: "Term 2", fees: 250.5, remarks: "late" },
];

describe("SimpleTable", () => {
  it("formats cells: hidden columns skipped, currency, custom render", () => {
    render(<SimpleTable columns={columns} data={data} />);
    expect(screen.queryByText("ID")).toBeNull();
    expect(screen.getByText("GHS 100.00")).toBeInTheDocument();
    expect(screen.getByText("GHS 250.50")).toBeInTheDocument();
    expect(screen.getByText("** ok **")).toBeInTheDocument();
    expect(cellText({ field: "x" }, {})).toBe("");
  });

  it("searches the plain columns", async () => {
    render(<SimpleTable columns={columns} data={data} search />);
    await userEvent.type(screen.getByLabelText("Search table"), "term 2");
    expect(screen.queryByText("Term 1")).toBeNull();
    expect(screen.getByText("Term 2")).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText("Search table"));
    await userEvent.type(screen.getByLabelText("Search table"), "zzz");
    expect(screen.getByText("Nothing matches your search.")).toBeInTheDocument();
  });

  it("expands a row to show its detail", async () => {
    render(<SimpleTable columns={columns} data={data} detailPanel={({ rowData }) => <p>Detail for {rowData.term}</p>} />);
    expect(screen.queryByText("Detail for Term 1")).toBeNull();
    await userEvent.click(screen.getAllByRole("button", { name: "Show details" })[0]);
    expect(await screen.findByText("Detail for Term 1")).toBeInTheDocument();
  });

  it("shows the empty message and a refresh button", async () => {
    const refresh = vi.fn();
    const { unmount } = render(<SimpleTable columns={columns} data={[]} addButtonMessage="No Fees History Found" />);
    expect(screen.getByText("No Fees History Found")).toBeInTheDocument();
    unmount();
    render(<SimpleTable columns={columns} data={data} handleRefresh={refresh} />);
    await userEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(refresh).toHaveBeenCalled();
  });
});
