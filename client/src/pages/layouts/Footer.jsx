import { Box, Link, Typography } from "@mui/material";
import React from "react";

// A quiet footer: small grey text on the page, no dark band.
const Footer = () => {
  return (
    <Box component="footer" sx={{ display: "grid", placeItems: "center", gap: 0.5, py: 2, px: 2, borderTop: 1, borderColor: "divider" }}>
      <Typography variant="caption" color="text.secondary" textAlign="center">
        Copyright &copy; {new Date().getFullYear()} |{" "}
        <Link href="https://nanaakwasi.dev" target="_blank" rel="noreferrer" underline="always">
          FrebbyTech Consults
        </Link>
      </Typography>
      <Typography variant="caption" color="text.secondary" textAlign="center">
        For more information contact: +233543772591,+233560372844
      </Typography>
    </Box>
  );
};

export default Footer;
