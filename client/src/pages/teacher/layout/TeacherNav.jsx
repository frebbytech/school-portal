import React from "react";
import { AppBar, Container, Toolbar } from "@mui/material";
import NavLinkItem from "@/components/list/NavLinkItem";

const TeacherNav = () => {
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
            <NavLinkItem to="/teacher" color="#009fb7" text="All Teachers" />
            <NavLinkItem
              to="/teacher/levels"
              color="#009fb7"
              text="Assigned Levels"
            />
            <NavLinkItem
              to="/teacher/courses"
              color="#009fb7"
              text="Assigned Courses"
            />
          </Container>
        </Toolbar>
      </AppBar>
    </>
  );
};

export default TeacherNav;
