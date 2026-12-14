import React from "react";
import { Stack, Typography } from "@mui/material";
import PropTypes from "prop-types";
const ProfileItem = ({ label, text, size, labelStyle, valueStyle }) => {
  return (
    <Stack direction="row" columnGap={{ xs: 2, sm: 5 }} paddingY={1}>
      <Typography
        fontSize={size || 14}
        sx={{
          width: { xs: "40%", sm: "30%" },
          flexShrink: 0,
          whiteSpace: { xs: "normal", sm: "nowrap" },
          fontWeight: "bold",
          ...labelStyle,
        }}
      >
        {label}
      </Typography>
      <Typography
        fontSize={size || 14}
        sx={{
          color: "primary",
          width: { xs: "auto", sm: "50%" },
          flex: { xs: 1, sm: "none" },
          minWidth: 0,
          overflowWrap: "anywhere",
          textTransform: "capitalize",
          ...valueStyle,
        }}
      >
        {text}
      </Typography>
    </Stack>
  );
};

ProfileItem.propTypes = {
  label: PropTypes.string,
  text: PropTypes.string,
};

export default ProfileItem;
