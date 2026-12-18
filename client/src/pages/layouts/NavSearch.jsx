import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { Box, Dialog, InputBase, List, ListItemButton, Typography } from "@mui/material";
import SearchRounded from "@mui/icons-material/SearchRounded";
import { useNavigate } from "react-router-dom";

import { flattenNav, searchNav } from "./navConfig";

// "Go to page": type part of a page's name, arrow keys to choose, Enter to open. Opens from the
// search button in the top bar or with Ctrl+K (Cmd+K on a Mac). It searches the same menu the
// sidebar shows, so it never offers a page the person cannot open.
const NavSearch = ({ open, onClose, sections }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const activeRef = useRef(null);

  const pages = useMemo(() => flattenNav(sections), [sections]);
  const results = useMemo(() => searchNav(pages, query), [pages, query]);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);

  useEffect(() => {
    // Keep the highlighted result in view while moving with the arrow keys.
    activeRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [active]);

  const go = (page) => {
    if (!page) return;
    onClose();
    navigate(page.to);
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      go(results[active]);
    }
  };

  const optionId = (i) => `${listId}-option-${i}`;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-label="Search pages"
      sx={{ "& .MuiDialog-container": { alignItems: "flex-start" }, "& .MuiDialog-paper": { mt: { xs: 6, sm: 12 }, mx: 2, width: "100%" } }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 2, py: 1.5, borderBottom: 1, borderColor: "divider" }}>
        <SearchRounded sx={{ color: "text.secondary" }} />
        <InputBase
          autoFocus
          fullWidth
          placeholder="Search pages"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          inputProps={{
            "aria-label": "Search pages",
            role: "combobox",
            "aria-expanded": true,
            "aria-controls": listId,
            "aria-activedescendant": results.length ? optionId(active) : undefined,
            "aria-autocomplete": "list",
          }}
        />
      </Box>
      <List id={listId} role="listbox" aria-label="Pages" disablePadding sx={{ maxHeight: 360, overflowY: "auto", p: 1 }}>
        {results.map((page, i) => {
          const Icon = page.icon;
          const selected = i === active;
          return (
            <ListItemButton
              key={page.to + page.title}
              id={optionId(i)}
              ref={selected ? activeRef : null}
              component="div"
              role="option"
              aria-selected={selected}
              selected={selected}
              tabIndex={-1}
              onClick={() => go(page)}
              onMouseMove={() => setActive(i)}
              sx={{ borderRadius: "8px", gap: 1.5, minHeight: 44 }}
            >
              <Icon sx={{ fontSize: 20, color: "text.secondary" }} />
              <Typography variant="body1" sx={{ flex: 1 }}>
                {page.title}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {page.section}
              </Typography>
            </ListItemButton>
          );
        })}
        {!results.length && (
          <Typography role="status" variant="body2" color="text.secondary" sx={{ p: 2, textAlign: "center" }}>
            No pages match &ldquo;{query}&rdquo;.
          </Typography>
        )}
      </List>
      <Typography variant="caption" color="text.secondary" sx={{ display: { xs: "none", sm: "block" }, px: 2, py: 1, borderTop: 1, borderColor: "divider" }}>
        Up and down arrows to move, Enter to open, Esc to close
      </Typography>
    </Dialog>
  );
};

NavSearch.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  sections: PropTypes.array.isRequired,
};

export default NavSearch;
