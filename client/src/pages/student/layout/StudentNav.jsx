import React from "react";
import { AppBar, Container, Toolbar } from "@mui/material";
import NavLinkItem from "@/components/list/NavLinkItem";

const StudentNav = () => {
  return (
    <>
      <AppBar position="sticky" sx={{ bgcolor: "background.paper" }} elevation={0}>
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
            <NavLinkItem to="/student" color="#009fb7" text="Home" />
            <NavLinkItem
              to="/student/view"
              color="#009fb7"
              text="All Students"
            />
            <NavLinkItem to="/student/new" color="#009fb7" text="New Student" />
          </Container>
        </Toolbar>
      </AppBar>
    </>
  );
};

export default StudentNav;
