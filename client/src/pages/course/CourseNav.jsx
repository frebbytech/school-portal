import React from "react";
import { AppBar, Container, Toolbar } from "@mui/material";
import NavLinkItem from "../../components/list/NavLinkItem";

const CourseNav = () => {
  return (
    <>
      <AppBar
        position="sticky"
        sx={{ bgcolor: "background.paper", zIndex: 999 }}
        elevation={0}
      >
        <Toolbar>
          <Container
            // direction='row'
            sx={{
              width: { xs: 300, sm: "100%" },
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexWrap: "wrap",
              gap: 2,
              paddingY: 1,
              bgcolor: "background.paper",
            }}
          >
            <NavLinkItem to="" color="#009fb7" text="Overview" />
            <NavLinkItem to="level" color="#009fb7" text="Levels" />
            <NavLinkItem to="assign" color="#009fb7" text="Courses" />
            {/* <NavLinkItem to='settings' color='secondary' text='Settings' /> */}
          </Container>
        </Toolbar>
      </AppBar>
    </>
  );
};

export default CourseNav;
