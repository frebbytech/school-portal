import React, { useId, useState } from "react";
import PropTypes from "prop-types";
import { Collapse, List, ListItemButton, Tooltip, Typography } from "@mui/material";
import ExpandMoreRounded from "@mui/icons-material/ExpandMoreRounded";
import { useLocation } from "react-router-dom";
import { isCurrent } from "@/pages/layouts/navConfig";
import { navItemSx } from "@/components/DrawerItem";

// A sidebar entry that opens a list of sub-pages. It starts open when the current page is one of
// them, and its row is tinted while you are inside the group.
function NavLinkItemCollapse({ to, title, children, icon, collapsed = false }) {
  const { pathname } = useLocation();
  const inside = isCurrent(pathname, to);
  const [open, setOpen] = useState(inside);
  const listId = useId();

  return (
    <>
      <Tooltip title={collapsed ? title : ""} placement="right">
        <ListItemButton
          selected={inside}
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={listId}
          aria-label={collapsed ? title : undefined}
          sx={(theme) => navItemSx(theme, { collapsed, nested: false })}
        >
          {icon}
          {!collapsed && (
            <>
              <Typography variant="body1" component="span" noWrap sx={{ flex: 1, fontWeight: "inherit", color: "inherit" }}>
                {title}
              </Typography>
              <ExpandMoreRounded
                sx={{ transition: "transform 200ms", transform: open ? "rotate(180deg)" : "none" }}
              />
            </>
          )}
        </ListItemButton>
      </Tooltip>
      <Collapse in={open} timeout="auto" unmountOnExit>
        <List id={listId} disablePadding sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
          {children}
        </List>
      </Collapse>
    </>
  );
}

NavLinkItemCollapse.propTypes = {
  to: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  icon: PropTypes.node,
  collapsed: PropTypes.bool,
  children: PropTypes.node,
};

export default NavLinkItemCollapse;
