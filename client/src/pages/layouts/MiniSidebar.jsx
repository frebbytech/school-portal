import React, { useMemo } from "react";
import PropTypes from "prop-types";
import { Avatar, Box, Button, Divider, Drawer, IconButton, Typography } from "@mui/material";
import CloseRounded from "@mui/icons-material/CloseRounded";
import ExitToAppRounded from "@mui/icons-material/ExitToAppRounded";
import SchoolRounded from "@mui/icons-material/SchoolRounded";
import { Link } from "react-router-dom";

import SidebarNav from "./SidebarNav";
import { useNavSections } from "./useNavSections";
import { useAuth } from "@/hooks/useAuth";
import { getLevelInitials } from "@/config/helper";

// The menu on phones and tablets: the same entries as the sidebar, in a slide-over drawer that
// closes when a page is chosen.
const MiniSidebar = ({ open, setOpen }) => {
  const { logOutUser, school_info } = useAuth();
  const sections = useNavSections();

  const handleClose = () => setOpen(false);

  const schoolName = school_info?.name || "School";
  const initials = useMemo(() => getLevelInitials(schoolName), [schoolName]);

  return (
    <Drawer open={open} onClose={handleClose} sx={{ zIndex: 9999 }} slotProps={{ paper: { sx: { width: 300, maxWidth: "85vw" } } }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 2, py: 1.5 }}>
        <Link to="/" onClick={handleClose} aria-label="Dashboard" style={{ display: "flex", flexShrink: 0 }}>
          {school_info?.badge ? (
            <Avatar alt="School logo" loading="lazy" srcSet={school_info.badge} sx={{ width: 40, height: 40, bgcolor: "background.paper", color: "primary.main", border: 1, borderColor: "divider" }}>
              {initials}
            </Avatar>
          ) : (
            <SchoolRounded color="primary" sx={{ width: 40, height: 40 }} />
          )}
        </Link>
        <Typography variant="subtitle2" noWrap sx={{ flex: 1, minWidth: 0 }}>
          {schoolName}
        </Typography>
        <IconButton aria-label="Close menu" onClick={handleClose}>
          <CloseRounded />
        </IconButton>
      </Box>
      <Divider />
      <Box sx={{ flex: 1, overflowY: "auto", px: 1.5, py: 1.5 }}>
        <SidebarNav sections={sections} onNavigate={handleClose} />
      </Box>
      <Divider />
      <Box sx={{ p: 1.5 }}>
        <Button color="inherit" fullWidth startIcon={<ExitToAppRounded />} onClick={logOutUser} sx={{ justifyContent: "flex-start", px: 1.5, color: "text.secondary" }}>
          Log out
        </Button>
      </Box>
    </Drawer>
  );
};

MiniSidebar.propTypes = {
  open: PropTypes.bool.isRequired,
  setOpen: PropTypes.func.isRequired,
};

export default MiniSidebar;
