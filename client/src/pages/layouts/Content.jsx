import Box from "@mui/material/Box";

// The page area: the page grey behind the cards, content kept to 1440px on very wide screens.
// minWidth 0 lets a wide table scroll inside its own box instead of stretching the whole page.
function Content({ children }) {
  return (
    <Box
      sx={{
        py: 2,
        flex: 1,
        width: "100%",
        maxWidth: 1440,
        mx: "auto",
        minWidth: 0,
        minHeight: "calc(100svh - 160px)",
      }}
    >
      {children}
    </Box>
  );
}

export default Content;
