import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  Divider,
  IconButton,
  InputAdornment,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField,
  Tooltip,
  Typography,
  Collapse,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import {
  Add,
  AddCircleRounded,
  Delete,
  FileDownloadRounded,
  KeyboardArrowDown,
  KeyboardArrowUp,
  Refresh,
  Search,
  ViewColumnRounded,
} from "@mui/icons-material";
import { formatDate } from "@/lib/dates";
import { clickable } from "@/lib/a11y";
import { currencyFormatter } from "@/config/currencyFormatter";
import CustomTableTitle from "../custom/CustomTableTitle";
import EmptyDataContainer from "../EmptyDataContainer";
import AnimatedContainer from "../animations/AnimatedContainer";
import TableSkeleton from "../skeleton/TableSkeleton";
import { filterRows, rowKey, safeFileName, sortRows, toCsv } from "./tableLogic";

const PAGE_SIZE_OPTIONS = [3, 5, 10, 20, 30, 40, 50, 100];
const HEADER_STYLE = {
  color: "rgb(1, 46, 84)",
  fontWeight: "bold",
  backgroundColor: "whitesmoke",
  textTransform: "uppercase",
  whiteSpace: "nowrap",
};

// What a cell shows when the column has no `render`
const cellValue = (column, row) => {
  const value = row?.[column.field];
  if (value === undefined || value === null) return "";
  if (column.type === "currency") return currencyFormatter(Number(value) || 0);
  if (column.type === "date") return formatDate(value, undefined, String(value));
  return value;
};

const cellStyleOf = (column, row) =>
  typeof column.cellStyle === "function" ? column.cellStyle(row?.[column.field], row) : column.cellStyle;

const saveCsv = (text, name) => {
  // The byte-order mark makes Excel read accents and cedis correctly
  const blob = new Blob(["﻿", text], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeFileName(name)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

/**
 * The admin app's table (a plain MUI table; it replaced material-table).
 *
 * columns: [{ title, field, render(row), type: "currency" | "date", width, cellStyle, hidden, sorting: false }]
 * Sorting by clicking a heading, search, paging, a column picker, row selection with a Delete button,
 * a CSV download of every row, a refresh button, an add button, expandable rows (`detailPanel(row)`),
 * a loading skeleton and an empty state.
 * options: { search, selection (default true), paging, pageSize, pageSizeOptions, columnsButton,
 *            exportButton (default true), toolbar, sorting, header, rowStyle }
 */
function DataTable({
  title,
  subtitle,
  exportFileName,
  isPending,
  search,
  style,
  columns = [],
  data,
  options = {},
  onRowClick,
  onDeleteClicked,
  onSelectionChange,
  handleRefresh,
  showAddButton,
  showPaging,
  addButtonIcon,
  addButtonImg,
  addButtonText,
  addButtonMessage,
  onAddButtonClicked,
  autoCompleteComponent,
  otherButtons,
  detailPanel,
}) {
  const { breakpoints } = useTheme();
  const wide = useMediaQuery(breakpoints.up("sm"));

  const canSearch = options.search ?? search ?? false;
  const canSelect = options.selection ?? true;
  const canExport = options.exportButton ?? true;
  const canPickColumns = options.columnsButton ?? true;
  const showToolbar = options.toolbar ?? true;
  const showHeader = options.header ?? true;
  const paged = options.paging ?? !showPaging; // an old quirk kept as it was: showPaging turns paging OFF
  const sizes = options.pageSizeOptions ?? PAGE_SIZE_OPTIONS;
  const canSort = options.sorting ?? true;

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ field: null, direction: null });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(options.pageSize ?? 10);
  const [shownOff, setShownOff] = useState(() => new Set(columns.filter((c) => c.hidden).map((c) => c.field)));
  const [selected, setSelected] = useState(() => new Set());
  const [open, setOpen] = useState(null);
  const [menu, setMenu] = useState(null);

  const list = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const keyed = useMemo(() => list.map((row, index) => ({ row, key: rowKey(row, index) })), [list]);
  const visibleColumns = useMemo(() => columns.filter((c) => !shownOff.has(c.field)), [columns, shownOff]);

  // Search, then sort, then the page being looked at
  const filtered = useMemo(() => {
    return sortRows(filterRows(list, columns, query), sort.field, sort.direction);
  }, [list, columns, query, sort]);
  const keyOf = useMemo(() => new Map(keyed.map(({ row, key }) => [row, key])), [keyed]);

  const lastPage = Math.max(0, Math.ceil(filtered.length / rowsPerPage) - 1);
  const safePage = Math.min(page, lastPage);
  const pageRows = paged ? filtered.slice(safePage * rowsPerPage, safePage * rowsPerPage + rowsPerPage) : filtered;

  // Selection follows the rows: one that is no longer in the data (deleted, refreshed away) is dropped
  const signature = keyed.map(({ key }) => String(key)).join("|");
  const onSelectionChangeRef = useRef(onSelectionChange);
  onSelectionChangeRef.current = onSelectionChange;
  useEffect(() => {
    setSelected((current) => {
      if (!current.size) return current;
      const alive = new Set(keyed.map(({ key }) => key));
      const kept = new Set([...current].filter((key) => alive.has(key)));
      if (kept.size === current.size) return current;
      onSelectionChangeRef.current?.(keyed.filter(({ key }) => kept.has(key)).map(({ row }) => row));
      return kept;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const rowsFor = (keys) => keyed.filter(({ key }) => keys.has(key)).map(({ row }) => row);
  const changeSelection = (keys) => {
    setSelected(keys);
    onSelectionChange?.(rowsFor(keys));
  };
  const toggleRow = (row) => {
    const key = keyOf.get(row);
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    changeSelection(next);
  };
  const pageKeys = pageRows.map((row) => keyOf.get(row));
  const allOnPage = pageKeys.length > 0 && pageKeys.every((key) => selected.has(key));
  const someOnPage = pageKeys.some((key) => selected.has(key));
  const togglePage = () => {
    const next = new Set(selected);
    pageKeys.forEach((key) => (allOnPage ? next.delete(key) : next.add(key)));
    changeSelection(next);
  };

  const cycleSort = (field) =>
    setSort((s) => {
      if (s.field !== field) return { field, direction: "asc" };
      if (s.direction === "asc") return { field, direction: "desc" };
      return { field: null, direction: null };
    });

  const toggleColumn = (field) =>
    setShownOff((current) => {
      const next = new Set(current);
      if (next.has(field)) next.delete(field);
      else next.add(field);
      return next;
    });

  if (isPending) return <TableSkeleton />;

  if (Array.isArray(data) && data.length === 0) {
    return (
      <EmptyDataContainer
        img={addButtonImg}
        message={addButtonMessage}
        buttonText={addButtonText}
        onClick={onAddButtonClicked}
        showAddButton={showAddButton}
        otherButtons={otherButtons}
      />
    );
  }

  const selectedCount = selected.size;
  const columnCount = visibleColumns.length + (canSelect ? 1 : 0) + (detailPanel ? 1 : 0);
  const rowSx = { boxShadow: "0 1px 2px rgba(0,0,0,0.12)", ...(options.rowStyle || {}) };

  return (
    <AnimatedContainer>
      <Box
        className="table-container"
        sx={{ borderRadius: 0, width: { xs: "100%", md: "95%", lg: "100%" }, marginInline: "auto", py: 4 }}
      >
        <Box sx={{ fontSize: 14, maxWidth: "90svw", minHeight: "60svh", marginInline: "auto", borderRadius: "12px", ...style }}>
          {showToolbar && (
            <>
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", p: 2, gap: 1, flexWrap: "wrap" }}>
                {title ? <CustomTableTitle title={title} subtitle={subtitle} /> : <span />}
                <Stack direction={{ xs: "column", md: "row" }} gap={1}>
                  {otherButtons}
                  {showAddButton &&
                    (wide ? (
                      <Button variant="contained" startIcon={addButtonIcon || <Add />} disableElevation onClick={() => onAddButtonClicked()}>
                        {addButtonText}
                      </Button>
                    ) : (
                      <Tooltip title={addButtonText || "Add new"}>
                        <IconButton aria-label="Add" onClick={() => onAddButtonClicked()}>
                          {addButtonIcon || <AddCircleRounded color="primary" sx={{ width: 32, height: 32 }} />}
                        </IconButton>
                      </Tooltip>
                    ))}
                </Stack>
              </Box>
              <Divider />
              {autoCompleteComponent && <Box sx={{ p: 2, display: "flex", justifyContent: "flex-end" }}>{autoCompleteComponent}</Box>}

              <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ px: 2, py: 1.5 }} className="hide-on-print">
                {canSearch && (
                  <TextField
                    size="small"
                    placeholder="Search"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPage(0);
                    }}
                    sx={{ flex: 1, minWidth: 180, maxWidth: 520, display: { xs: "none", sm: "block" } }}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <Search fontSize="small" />
                          </InputAdornment>
                        ),
                        sx: { borderRadius: "24px" },
                      },
                      htmlInput: { "aria-label": "Search table" },
                    }}
                  />
                )}
                <Box sx={{ flexGrow: 1 }} />
                {selectedCount > 0 && (
                  <>
                    <Typography variant="body2" role="status">
                      {selectedCount} row{selectedCount === 1 ? "" : "s"} selected
                    </Typography>
                    {onDeleteClicked && (
                      <Tooltip title="Delete">
                        <IconButton aria-label="Delete" onClick={(event) => onDeleteClicked(event, rowsFor(selected))}>
                          <Delete />
                        </IconButton>
                      </Tooltip>
                    )}
                  </>
                )}
                {canPickColumns && columns.some((c) => c.field) && (
                  <Tooltip title="Show or hide columns">
                    <IconButton aria-label="Show or hide columns" onClick={(event) => setMenu(event.currentTarget)}>
                      <ViewColumnRounded />
                    </IconButton>
                  </Tooltip>
                )}
                {canExport && (
                  <Tooltip title="Download CSV">
                    <IconButton
                      aria-label="Download CSV"
                      onClick={() => saveCsv(toCsv(list, visibleColumns), exportFileName || title || "export")}
                    >
                      <FileDownloadRounded />
                    </IconButton>
                  </Tooltip>
                )}
                {handleRefresh && (
                  <Tooltip title="Refresh">
                    <IconButton aria-label="Refresh" onClick={() => handleRefresh()}>
                      <Refresh />
                    </IconButton>
                  </Tooltip>
                )}
              </Stack>
              <Menu anchorEl={menu} open={Boolean(menu)} onClose={() => setMenu(null)}>
                {columns
                  .filter((c) => c.field)
                  .map((c) => (
                    <MenuItem key={c.field} dense onClick={() => toggleColumn(c.field)}>
                      <Checkbox edge="start" size="small" checked={!shownOff.has(c.field)} tabIndex={-1} disableRipple />
                      <ListItemText primary={c.title ?? c.field} />
                    </MenuItem>
                  ))}
              </Menu>
            </>
          )}

          <TableContainer>
            <Table size="small" sx={{ borderCollapse: "separate", borderSpacing: 0 }}>
              {showHeader && (
                <TableHead>
                  <TableRow>
                    {canSelect && (
                      <TableCell padding="checkbox" sx={HEADER_STYLE}>
                        <Checkbox
                          size="small"
                          checked={allOnPage}
                          indeterminate={someOnPage && !allOnPage}
                          onChange={togglePage}
                          inputProps={{ "aria-label": "Select all rows on this page" }}
                        />
                      </TableCell>
                    )}
                    {detailPanel && <TableCell sx={{ ...HEADER_STYLE, width: 40 }} />}
                    {visibleColumns.map((c, i) => {
                      const sortable = canSort && c.sorting !== false && Boolean(c.field);
                      const active = sort.field === c.field && sort.direction;
                      return (
                        <TableCell
                          key={c.field ?? `col-${i}`}
                          sx={{ ...HEADER_STYLE, width: c.width }}
                          aria-sort={active ? (sort.direction === "asc" ? "ascending" : "descending") : undefined}
                        >
                          {sortable ? (
                            <TableSortLabel active={Boolean(active)} direction={active || "asc"} onClick={() => cycleSort(c.field)}>
                              {c.title}
                            </TableSortLabel>
                          ) : (
                            c.title
                          )}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                </TableHead>
              )}
              <TableBody>
                {pageRows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={columnCount || 1}>Nothing matches your search.</TableCell>
                  </TableRow>
                )}
                {pageRows.map((row) => {
                  const key = keyOf.get(row);
                  const expanded = open === key;
                  const isSelected = selected.has(key);
                  const rowProps = onRowClick ? clickable(() => onRowClick(row)) : {};
                  return (
                    <React.Fragment key={key}>
                      <TableRow hover selected={isSelected} sx={{ ...rowSx, cursor: onRowClick ? "pointer" : undefined }} {...rowProps}>
                        {canSelect && (
                          <TableCell padding="checkbox" onClick={(event) => event.stopPropagation()}>
                            <Checkbox
                              size="small"
                              checked={isSelected}
                              onChange={() => toggleRow(row)}
                              inputProps={{ "aria-label": "Select row" }}
                            />
                          </TableCell>
                        )}
                        {detailPanel && (
                          <TableCell onClick={(event) => event.stopPropagation()}>
                            <IconButton
                              size="small"
                              aria-label={expanded ? "Hide details" : "Show details"}
                              aria-expanded={expanded}
                              onClick={() => setOpen(expanded ? null : key)}
                            >
                              {expanded ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
                            </IconButton>
                          </TableCell>
                        )}
                        {visibleColumns.map((c, i) => (
                          <TableCell key={c.field ?? `col-${i}`} sx={cellStyleOf(c, row)}>
                            {c.render ? c.render(row) : cellValue(c, row)}
                          </TableCell>
                        ))}
                      </TableRow>
                      {detailPanel && expanded && (
                        <TableRow>
                          <TableCell sx={{ py: 0 }} colSpan={columnCount}>
                            <Collapse in unmountOnExit>
                              <Box sx={{ py: 2 }}>{detailPanel(row)}</Box>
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

          {paged && (
            <TablePagination
              component="div"
              className="hide-on-print"
              count={filtered.length}
              page={safePage}
              onPageChange={(_event, next) => setPage(next)}
              rowsPerPage={rowsPerPage}
              rowsPerPageOptions={sizes}
              onRowsPerPageChange={(event) => {
                setRowsPerPage(Number(event.target.value));
                setPage(0);
              }}
            />
          )}
        </Box>
      </Box>
    </AnimatedContainer>
  );
}

export default DataTable;
