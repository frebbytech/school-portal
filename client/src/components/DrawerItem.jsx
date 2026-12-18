import React from "react";
import PropTypes from "prop-types";
import { ListItemButton, Tooltip, Typography } from "@mui/material";
import { NavLink } from "react-router-dom";
import { tokensFor } from "@shared/theme/tokens";

// One sidebar link: a rounded row, the current page shown as a teal-tinted pill.
// `collapsed` shows only the icon (the name moves to a tooltip and the accessible name).
export const navItemSx = (theme, { collapsed, nested }) => {
  const t = tokensFor(theme);
  return {
    minHeight: 40,
    borderRadius: "8px",
    gap: 1.5,
    px: collapsed ? 0 : 1.5,
    ml: nested && !collapsed ? 2 : 0,
    justifyContent: collapsed ? "center" : "flex-start",
    color: t.textSecondary,
    fontWeight: 500,
    "& .MuiSvgIcon-root": { fontSize: 20, flexShrink: 0 },
    "&:hover": { backgroundColor: t.hover, color: t.text },
    "&.active, &.Mui-selected": {
      backgroundColor: t.accentTint,
      color: t.accentText,
      fontWeight: 600,
      "&:hover": { backgroundColor: t.accentTint },
    },
  };
};

const DrawerItem = ({ title, icon, to, collapsed = false, nested = false, onNavigate }) => (
  <Tooltip title={collapsed ? title : ""} placement="right">
    <ListItemButton
      component={NavLink}
      to={to}
      end
      onClick={onNavigate}
      aria-label={collapsed ? title : undefined}
      sx={(theme) => navItemSx(theme, { collapsed, nested })}
    >
      {icon}
      {!collapsed && (
        <Typography variant="body1" component="span" noWrap sx={{ fontWeight: "inherit", color: "inherit" }}>
          {title}
        </Typography>
      )}
    </ListItemButton>
  </Tooltip>
);

DrawerItem.propTypes = {
  title: PropTypes.string.isRequired,
  icon: PropTypes.node,
  to: PropTypes.string.isRequired,
  collapsed: PropTypes.bool,
  nested: PropTypes.bool,
  onNavigate: PropTypes.func,
};

export default DrawerItem;
