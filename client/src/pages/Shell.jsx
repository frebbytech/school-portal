import React from "react";
import { Outlet } from "react-router-dom";
import { Box } from "@mui/material";
import Footer from "./layouts/Footer";
import Sidebar from "./layouts/Sidebar";
import Content from "./layouts/Content";
import Header from "./layouts/Header";
import HomeLinks from "@/components/HomeLinks";

// The signed-in frame: sidebar on the left (a drawer on phones), then the top bar, the page and
// the footer. `minWidth: 0` on the page column is deliberate: without it one wide table makes the
// whole page wider than the screen (the same bug the student app had on phones).
const Shell = () => {
  return (
    <Box sx={{ display: "flex", alignItems: "flex-start", bgcolor: "background.default", minHeight: "100svh" }}>
      <Sidebar />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Header />
        <Content>
          <HomeLinks />
          <Outlet />
        </Content>
        <Footer />
      </Box>
    </Box>
  );
};

export default Shell;
