import React, { use, useEffect, useState } from "react";
import { Alert, AppBar, Badge, Box, Button, IconButton, Tooltip, useTheme } from "@mui/material";
import {
  DescriptionRounded,
  Menu,
  NotificationsRounded,
  SearchRounded,
} from "@mui/icons-material";
import ColorModeToggle from "@shared/components/toggles/ColorModeToggle";
import NavSearch from "./NavSearch";
import { useNavSections } from "./useNavSections";
import GlobalAlert from "@/components/alerts/GlobalAlert";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import QuickMessage from "@/components/modals/QuickMessage";
import MiniSidebar from "./MiniSidebar";
import NotificationDrawer from "@/components/dropdowns/NotificationDrawer";
import AccountDropdown from "@/components/dropdowns/AccountDropdown";
import AddSectionDropdown from "@/components/dropdowns/AddSectionDropdown";
import SchoolSessionDropdown from "@/components/dropdowns/SchoolSessionDropdown";
import { bgBlur } from "@/theme/css";
import NoteFormModal from "@/components/notes/NoteForm";
import { useCreateNote } from "@/hooks/useNotes";
import { useNotifications } from "@/hooks/useNotifications";
import { useAuth } from "@/hooks/useAuth";
import _ from "lodash";
import { SCHOOL_PERMISSION, USER_ROLE } from "@/mockup/columns/sessionColumns";

function Header() {
  const { palette } = useTheme();
  const { user, school_info } = useAuth();
  const { data } = useNotifications();
  const [modalOpen, setModalOpen] = useState(false);
  const [openMiniBar, setOpenMiniBar] = useState(false);
  const [openNotificationDrawer, setOpenNotificationDrawer] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const navSections = useNavSections();
  const {
    schoolSessionState: { generalAlert },
    schoolSessionDispatch,
  } = use(SchoolSessionContext);
  const createNote = useCreateNote();

  const handleOpenBar = () => setOpenMiniBar(true);

  // Ctrl+K (Cmd+K on a Mac) opens the page search from anywhere.
  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const handleOpenNotificationDrawer = () => setOpenNotificationDrawer(true);

  const closeGeneralAlert = () => {
    schoolSessionDispatch({
      type: "openGeneralAlert",
      payload: {
        message: "",
        severity: "",
      },
    });
  };

  const handleSubmit = (data, done) => {
    createNote.mutate(data, { onSuccess: done });
  };

  // A slow or failed notification request must not replace the whole header: the bell
  // simply shows no number until the list has loaded (the drawer explains a failure).

  const activeNotifications =
    _.isArray(data) && data?.filter((notif) => notif?.active);

  return (
    <>
      <GlobalAlert />
      {generalAlert?.message && (
        <Alert
          severity={generalAlert?.severity}
          onClose={closeGeneralAlert}
          sx={{
            zIndex: 999999,
            position: "fixed",
            bottom: 0,
            left: 0,
            right: 0,
          }}
        >
          {generalAlert?.message}
        </Alert>
      )}
      <QuickMessage />

      <MiniSidebar open={openMiniBar} setOpen={setOpenMiniBar} />

      <NotificationDrawer
        open={openNotificationDrawer}
        setOpen={setOpenNotificationDrawer}
      />
      <NavSearch open={searchOpen} onClose={() => setSearchOpen(false)} sections={navSections} />
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{
          width: "100%",
          px: { xs: 1, md: 3 },
          py: 1.5,
          zIndex: 999,
          color: "text.primary",
          ...bgBlur({
            color: palette.background.default,
          }),
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Box sx={{ display: { xs: "inline-flex", md: "none" } }}>
            <IconButton aria-label="Open menu" onClick={handleOpenBar}>
              <Menu />
            </IconButton>
          </Box>

          {/* Page search: a wide button on desktop, an icon on small screens. */}
          <Button
            color="inherit"
            onClick={() => setSearchOpen(true)}
            startIcon={<SearchRounded />}
            sx={{
              display: { xs: "none", md: "inline-flex" },
              justifyContent: "flex-start",
              minWidth: 260,
              color: "text.secondary",
              bgcolor: "background.paper",
              border: 1,
              borderColor: "divider",
              fontWeight: 400,
            }}
          >
            <Box component="span" sx={{ flex: 1, textAlign: "left" }}>
              Search pages
            </Box>
            <Box component="kbd" sx={{ fontFamily: "inherit", fontSize: 11, px: 0.75, py: 0.25, border: 1, borderColor: "divider", borderRadius: "4px" }}>
              Ctrl K
            </Box>
          </Button>
          <Tooltip title="Search pages">
            <IconButton aria-label="Search pages" onClick={() => setSearchOpen(true)} sx={{ display: { xs: "inline-flex", md: "none" } }}>
              <SearchRounded />
            </IconButton>
          </Tooltip>

          <Box sx={{ flexGrow: 1 }} />

          <Box sx={{ display: { xs: "none", sm: "inline-flex" } }}>
            <SchoolSessionDropdown />
          </Box>

          {school_info.permissions?.includes(SCHOOL_PERMISSION.NOTES_BOARD) && (
            <Tooltip title="Add Note">
              <IconButton aria-label="Add Note" onClick={() => setModalOpen(true)}>
                <DescriptionRounded />
              </IconButton>
            </Tooltip>
          )}
          {user.role === USER_ROLE.ADMIN && <AddSectionDropdown />}

          <ColorModeToggle />

          <Tooltip title="Notifications">
            <IconButton aria-label="Notifications" onClick={handleOpenNotificationDrawer}>
              <Badge badgeContent={activeNotifications?.length} color="error">
                <NotificationsRounded />
              </Badge>
            </IconButton>
          </Tooltip>

          <AccountDropdown />
        </Box>
      </AppBar>

      <NoteFormModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
        }}
        onSubmit={handleSubmit}
      />
    </>
  );
}

export default Header;
