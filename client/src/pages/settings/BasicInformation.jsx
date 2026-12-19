import React, { useContext, useEffect } from "react";
import {
  Alert,
  Box,
  Container,
  Divider,
  Stack,
  TextField,
  Typography,
  Button,
  Autocomplete,
} from "@mui/material";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { useMutation } from "@tanstack/react-query";
import { thrownMessage } from "@/lib/formErrors";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { UserContext } from "@/context/providers/UserProvider";
import { alertError, alertSuccess } from "@/context/actions/globalAlertActions";
import { putSchool } from "@/api/schoolAPI";
import CustomFormControl from "@/components/inputs/CustomFormControl";
import * as yup from "yup";
import { REGIONS } from "@/mockup/data/regions";

// ✅ Define validation schema
const schema = yup.object().shape({
  name: yup.string().required("School name is required"),
  address: yup.string().required("Address is required"),
  location: yup.string().required("Address Line 2 is required"),
  region: yup.string().required("Region is required"),
  email: yup
    .string()
    .required("Email is required")
    .email("Invalid email address")
    .nullable(),
  website: yup.string().url("Invalid website URL").nullable(),
  phonenumber: yup
    .string()
    .required("Phone number is required")
    .matches(
      /^[\d\s-]+$/,
      "Only numbers and dashes (-) allowed, e.g. 0244123456 - 0209876543"
    ),
  motto: yup.string().nullable(),
});

const BasicInformation = () => {
  const { school_info, updateSchoolInformation } = useContext(UserContext);
  const { schoolSessionDispatch } = useContext(SchoolSessionContext);

  const { mutate, isPending } = useMutation({ mutationFn: putSchool });

  // ✅ Initialize React Hook Form
  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      _id: "",
      name: "",
      address: "",
      location: "",
      region: "",
      email: "",
      website: "",
      phonenumber: "",
      motto: "",
    },
  });

  // ✅ Reinitialize form when school_info changes
  useEffect(() => {
    if (school_info) {
      reset(school_info);
    }
  }, [school_info, reset]);

  // ✅ Submit handler
  const onSubmit = (values) => {
    mutate(values, {
      onSuccess: (response) => {
        // the app (header, receipts, report cards) reads the school from this state
        updateSchoolInformation(response);
        reset(response);
        schoolSessionDispatch(alertSuccess("Changes Saved"));
      },
      onError: (error) => {
        setError("root.server", { type: "server", message: thrownMessage(error) });
        schoolSessionDispatch(alertError(error));
      },
    });
  };

  return (
    <Container sx={{ borderRadius: "12px", bgcolor: "background.paper", p: 2 }}>
      <Box sx={{ placeSelf: "start" }}>
        <Typography variant="h6" color="primary">
          Basic Information
        </Typography>
        <Typography variant="caption" color="text.secondary" fontStyle="italic">
          Update your school&apos;s fundamental details.
        </Typography>
        <Divider />
      </Box>

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack spacing={3} pt={4}>
          {errors.root?.server && (
            <Alert severity="error">{errors.root.server.message}</Alert>
          )}
          {/* School Name */}
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="School Name"
                size="small"
                fullWidth
                error={!!errors.name}
                helperText={errors.name?.message}
              />
            )}
          />

          {/* Motto */}
          <Controller
            name="motto"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Motto/Tagline"
                size="small"
                fullWidth
                error={!!errors.motto}
                helperText={errors.motto?.message}
              />
            )}
          />

          {/* Address */}
          <Controller
            name="address"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Address Line 1"
                size="small"
                fullWidth
                error={!!errors.address}
                helperText={errors.address?.message}
              />
            )}
          />

          {/* Location */}
          <Controller
            name="location"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Address Line 2 (GPS)"
                size="small"
                fullWidth
                error={!!errors.location}
                helperText={errors.location?.message}
              />
            )}
          />

          <Autocomplete
            freeSolo
            fullWidth
            size="small"
            options={REGIONS}
            getOptionLabel={(option) => option || ""}
            value={watch("region") || ""}
            onInputChange={(_, value) => setValue("region", value)}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Region"
                fullWidth
                size="small"
                error={Boolean(errors.region)}
                helperText={errors.region?.message}
              />
            )}
          />

          {/* Email + Website */}
          <CustomFormControl>
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Email Address"
                  size="small"
                  type="email"
                  fullWidth
                  error={!!errors.email}
                  helperText={errors.email?.message}
                />
              )}
            />

            <Controller
              name="website"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Website"
                  size="small"
                  fullWidth
                  error={!!errors.website}
                  helperText={errors.website?.message}
                />
              )}
            />
          </CustomFormControl>

          {/* Phone Number */}
          <Controller
            name="phonenumber"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="Phone Number(s)"
                size="small"
                fullWidth
                placeholder="e.g. 0244192831 - 0233847287"
                error={!!errors.phonenumber}
                helperText={
                  errors.phonenumber?.message ||
                  'Separate multiple phone numbers with " - "'
                }
              />
            )}
          />

          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={isPending}
          >
            {isPending ? "Saving..." : "Save Settings"}
          </Button>
        </Stack>
      </form>
    </Container>
  );
};

export default BasicInformation;
