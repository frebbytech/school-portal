import { Avatar, Box, Container, Divider, Typography } from "@mui/material";
import React, { use, useState } from "react";
import CustomImageChooser from "@/components/inputs/CustomImageChooser";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { alertError, alertSuccess } from "@/context/actions/globalAlertActions";
import { useMutation } from "@tanstack/react-query";
import { imageProblem } from "@/lib/imageFile";
import { thrownMessage } from "@/lib/formErrors";
import { updateSchoolLogo } from "@/api/schoolAPI";
import { UserContext } from "@/context/providers/UserProvider";

function Logo() {
  const { school_info, updateSchoolInformation } = use(UserContext);

  const [badge, setBadge] = useState(school_info?.badge);
  const { schoolSessionDispatch } = use(SchoolSessionContext);
  const { mutate, isPending } = useMutation({ mutationFn: updateSchoolLogo });

  const uploadProfile = (e) => {
    const file = e.target?.files?.[0];
    if (!file) return;

    const problem = imageProblem(file, { maxBytes: 5 * 1024 * 1024, label: "badge" });
    if (problem) {
      schoolSessionDispatch(alertError(problem));
      e.target.value = "";
      return;
    }

    mutate(
      { id: school_info?.code, badge: file },
      {
        onSuccess: (updatedBadge) => {
          setBadge(updatedBadge);
          updateSchoolInformation({ badge: updatedBadge });
          schoolSessionDispatch(alertSuccess("School Badge Uploaded"));
        },
        onError: (error) => {
          schoolSessionDispatch(alertError(thrownMessage(error, "Could not update the school badge.")));
        },
        onSettled: () => {
          e.target.value = "";
        },
      }
    );
  };

  return (
    <Container
      // maxWidth="md"
      sx={{
        borderRadius: "12px",
        bgcolor: "background.paper",
        minHeight: "60vh",
        display: "grid",
        placeItems: "center",
        p: 2,
      }}
    >
      <Box sx={{ placeSelf: "start" }}>
        <Typography variant="h6" color="primary">
          School Logo
        </Typography>
        <Typography variant="caption" color="text.secondary" fontStyle="italic">
          Upload or change your school&apos;s official logo or badge.
        </Typography>
        <Divider />
      </Box>
      <Box
        sx={{
          width: "100%",
          height: "100%",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <CustomImageChooser handleImageUpload={uploadProfile}>
          <Avatar
            src={badge}
            alt="School badge"
            aria-busy={isPending}
            sx={{
              opacity: isPending ? 0.5 : 1,
              width: { xs: 150, sm: 200, md: 280 },
              height: { xs: 150, sm: 200, md: 280 },
              justifySelf: "center",
              alignSelf: "center",
            }}
          />
        </CustomImageChooser>
      </Box>
    </Container>
  );
}

export default Logo;
