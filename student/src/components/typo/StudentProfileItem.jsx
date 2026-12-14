import { Stack, Typography } from "@mui/material";
import React from "react";

const StudentProfileItem = ({ label, text }) => {
  return (
    <Stack direction="row" columnGap={{ xs: 2, sm: 5 }} paddingY={1}>
      <Typography variant="body2" sx={{ width: { xs: "35%", sm: "25%" }, flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography variant="body2" color="primary" sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
        {text}
      </Typography>
    </Stack>
  );
};

export default StudentProfileItem;
