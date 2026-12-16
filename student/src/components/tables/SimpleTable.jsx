import React, { useMemo, useState } from "react";
import {
  Box,
  Collapse,
  IconButton,
  InputAdornment,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
} from "@mui/material";
import { KeyboardArrowDown, KeyboardArrowUp, Refresh, Search } from "@mui/icons-material";
import CustomTableTitle from "../custom/CustomTableTitle";
import EmptyDataContainer from "../EmptyDataContainer";
import TableSkeleton from "../skeleton/TableSkeleton";
import { currencyFormatter } from "@/config/currencyFormatter";

// A plain MUI table (it replaces the old material-table based one).
// columns: [{ field, title, type: "currency", hidden, cellStyle, render(row) }]
// detailPanel: ({ rowData }) => node, shown when a row is expanded.
export const cellText = (column, row) => {
  const value = row?.[column.field];
  if (column.render) return column.render(row);
  if (value === undefined || value === null) return "";
  if (column.type === "currency") return currencyFormatter(Number(value) || 0);
  return value;
};

function SimpleTable({
  title,
  subtitle,
  columns = [],
  data,
  isPending,
  search,
  handleRefresh,
  otherButtons,
  detailPanel,
  addButtonImg,
  addButtonMessage = "Nothing to show",
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);
  const shown = useMemo(() => columns.filter((c) => !c.hidden), [columns]);

  const rows = useMemo(() => {
    const list = Array.isArray(data) ? data : [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter((row) =>
      shown.some((c) => !c.render && String(row?.[c.field] ?? "").toLowerCase().includes(q))
    );
  }, [data, query, shown]);

  if (isPending) return <TableSkeleton />;
  if (!Array.isArray(data) || data.length === 0) {
    return <EmptyDataContainer img={addButtonImg} message={addButtonMessage} />;
  }

  return (
    <Box sx={{ width: "100%", minWidth: 0, py: 2 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1} sx={{ p: 2 }}>
        {title ? <CustomTableTitle title={title} subtitle={subtitle} /> : <span />}
        <Stack direction="row" alignItems="center" gap={1} className="hide-on-print">
          {search && (
            <TextField
              size="small"
              placeholder="Search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search fontSize="small" />
                    </InputAdornment>
                  ),
                },
                htmlInput: { "aria-label": "Search table" },
              }}
            />
          )}
          {handleRefresh && (
            <Tooltip title="Refresh">
              <IconButton aria-label="Refresh" onClick={() => handleRefresh()}>
                <Refresh />
              </IconButton>
            </Tooltip>
          )}
          {otherButtons}
        </Stack>
      </Stack>

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: "whitesmoke" }}>
              {detailPanel && <TableCell sx={{ width: 40 }} />}
              {shown.map((c) => (
                <TableCell key={c.field} sx={{ fontWeight: 700, color: "rgb(0, 159, 183)", textTransform: "uppercase", whiteSpace: "nowrap" }}>
                  {c.title}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={shown.length + (detailPanel ? 1 : 0)}>Nothing matches your search.</TableCell>
              </TableRow>
            )}
            {rows.map((row, index) => {
              const id = row?._id ?? index;
              const expanded = open === id;
              return (
                <React.Fragment key={id}>
                  <TableRow hover>
                    {detailPanel && (
                      <TableCell>
                        <IconButton
                          size="small"
                          aria-label={expanded ? "Hide details" : "Show details"}
                          aria-expanded={expanded}
                          onClick={() => setOpen(expanded ? null : id)}
                        >
                          {expanded ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
                        </IconButton>
                      </TableCell>
                    )}
                    {shown.map((c) => (
                      <TableCell key={c.field} sx={c.cellStyle}>
                        {cellText(c, row)}
                      </TableCell>
                    ))}
                  </TableRow>
                  {detailPanel && (
                    <TableRow>
                      <TableCell sx={{ py: 0, border: expanded ? undefined : 0 }} colSpan={shown.length + 1}>
                        <Collapse in={expanded} unmountOnExit>
                          <Box sx={{ py: 2 }}>{detailPanel({ rowData: row })}</Box>
                        </Collapse>
                      </TableCell>
                    </TableRow>
                  )}
                </React.Fragment>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

export default SimpleTable;
