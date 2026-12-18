import React, { useMemo, useState } from "react";
import { Avatar, Box, Button, Divider, IconButton, Tooltip, Typography } from "@mui/material";
import ChevronLeftRounded from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import ExitToAppRounded from "@mui/icons-material/ExitToAppRounded";
import SchoolRounded from "@mui/icons-material/SchoolRounded";
import { Link } from "react-router-dom";

import SidebarNav from "./SidebarNav";
import { useNavSections } from "./useNavSections";
import { useAuth } from "@/hooks/useAuth";
import { getLevelInitials } from "@/config/helper";

export const SIDEBAR_WIDTH = 260;
export const SIDEBAR_RAIL_WIDTH = 72;

// The desktop sidebar: a white panel with a dotted right edge, the school's name and logo on top,
// the menu in the middle and Log out pinned at the bottom. It can shrink to an icon rail.
// Phones use MiniSidebar (a slide-over drawer) instead.
const Sidebar = () => {
  const [collapsed, setCollapsed] = useState(false);
  const { logOutUser, school_info } = useAuth();
  const sections = useNavSections();

  const schoolName = school_info?.name || "School";
  const initials = useMemo(() => getLevelInitials(schoolName), [schoolName]);

  return (
    <Box
      component="aside"
      sx={{
        position: "sticky",
        top: 0,
        height: "100svh",
        display: { xs: "none", md: "flex" },
        flexDirection: "column",
        flexShrink: 0,
        width: collapsed ? SIDEBAR_RAIL_WIDTH : SIDEBAR_WIDTH,
        transition: "width 200ms ease",
        bgcolor: "background.paper",
        borderRight: "1px dashed",
        borderColor: "divider",
        overflow: "hidden",
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: collapsed ? "column" : "row",
          alignItems: "center",
          gap: 1.5,
          px: collapsed ? 0 : 2,
          py: 2,
          minHeight: 72,
        }}
      >
        <Link to="/" aria-label="Dashboard" style={{ display: "flex", flexShrink: 0 }}>
          {school_info?.badge ? (
            <Avatar alt="School logo" loading="lazy" srcSet={school_info.badge} sx={{ width: 40, height: 40, bgcolor: "background.paper", color: "primary.main", border: 1, borderColor: "divider" }}>
              {initials}
            </Avatar>
          ) : (
            <SchoolRounded color="primary" sx={{ width: 40, height: 40 }} />
          )}
        </Link>
        {!collapsed && (
          <Typography variant="subtitle2" noWrap sx={{ flex: 1, minWidth: 0 }} title={schoolName}>
            {schoolName}
          </Typography>
        )}
        <Tooltip title={collapsed ? "Expand sidebar" : "Collapse sidebar"} placement="right">
          <IconButton aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} size="small" onClick={() => setCollapsed((c) => !c)}>
            {collapsed ? <ChevronRightRounded /> : <ChevronLeftRounded />}
          </IconButton>
        </Tooltip>
      </Box>

      <Box className="sidebar" sx={{ flex: 1, overflowY: "auto", px: 1.5, pb: 2 }}>
        <SidebarNav sections={sections} collapsed={collapsed} />
      </Box>

      <Divider />
      <Box sx={{ p: 1.5 }}>
        {collapsed ? (
          <Tooltip title="Log out" placement="right">
            <IconButton aria-label="Log out" onClick={logOutUser} sx={{ display: "flex", mx: "auto" }}>
              <ExitToAppRounded />
            </IconButton>
          </Tooltip>
        ) : (
          <Button color="inherit" fullWidth startIcon={<ExitToAppRounded />} onClick={logOutUser} sx={{ justifyContent: "flex-start", px: 1.5, color: "text.secondary" }}>
            Log out
          </Button>
        )}
      </Box>
    </Box>
  );
};

export default Sidebar;
