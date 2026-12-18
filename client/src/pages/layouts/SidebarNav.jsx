import React from "react";
import PropTypes from "prop-types";
import { Box, Divider, List, Typography } from "@mui/material";

import DrawerItem from "@/components/DrawerItem";
import NavLinkItemCollapse from "@/components/dropdowns/NavLinkItemCollapse";

// The menu itself, used by the desktop sidebar and the phone drawer. It only draws what
// `sections` (from navConfig.buildNav) contains.
const SidebarNav = ({ sections, collapsed = false, onNavigate }) => (
  <Box component="nav" aria-label="Main menu">
    {sections.map((section, index) => (
      <Box key={section.key} sx={{ mb: 1.5 }}>
        {collapsed ? (
          index > 0 && <Divider sx={{ mb: 1 }} />
        ) : (
          <Typography variant="overline" component="h2" sx={{ display: "block", px: 1.5, pb: 0.5, color: "text.secondary" }}>
            {section.heading}
          </Typography>
        )}
        <List disablePadding sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
          {section.items.map((entry) => {
            const Icon = entry.icon;
            if (entry.children?.length) {
              return (
                <NavLinkItemCollapse key={entry.to + entry.title} to={entry.to} title={entry.title} icon={<Icon />} collapsed={collapsed}>
                  {entry.children.map((child) => {
                    const ChildIcon = child.icon;
                    return (
                      <DrawerItem
                        key={child.to + child.title}
                        title={child.title}
                        to={child.to}
                        icon={<ChildIcon />}
                        collapsed={collapsed}
                        nested
                        onNavigate={onNavigate}
                      />
                    );
                  })}
                </NavLinkItemCollapse>
              );
            }
            return <DrawerItem key={entry.to + entry.title} title={entry.title} to={entry.to} icon={<Icon />} collapsed={collapsed} onNavigate={onNavigate} />;
          })}
        </List>
      </Box>
    ))}
  </Box>
);

SidebarNav.propTypes = {
  sections: PropTypes.array.isRequired,
  collapsed: PropTypes.bool,
  onNavigate: PropTypes.func,
};

export default SidebarNav;
