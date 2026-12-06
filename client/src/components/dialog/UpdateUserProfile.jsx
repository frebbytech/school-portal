import React, { useContext, useEffect, useState } from "react";
import Button from "@mui/material/Button";
import Avatar from "@mui/material/Avatar";
import Dialog from "@mui/material/Dialog";
import { Alert, FormControlLabel, Checkbox } from "@mui/material";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { mixed, object, ref, string } from "yup";
import { putUser } from "@/api/userAPI";
import CustomFormControl from "@/components/inputs/CustomFormControl";
import { phoneRegex } from "@/config/validationSchema";
import { alertError, alertSuccess } from "@/context/actions/globalAlertActions";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { uploadProfileImage } from "@/api/sessionAPI";
import { imageProblem } from "@/lib/imageFile";
import { thrownMessage } from "@/lib/formErrors";

import CustomDialogTitle from "@/components/dialog/CustomDialogTitle";
import CustomImageChooser from "@/components/inputs/CustomImageChooser";
import { UserContext } from "@/context/providers/UserProvider";
import { useSearchParams } from "react-router-dom";
import CustomDatePicker from "../inputs/CustomDatePicker";
import dayjs from "@/lib/dates";

const schema = object({
  firstname: string().trim().required("Required*"),
  lastname: string().trim().required("Required*"),
  username: string(),
  email: string().trim().email("Invalid email address!!!"),
  phonenumber: string().required("Required*").matches(phoneRegex, "Invalid Phone number"),
  dateofbirth: mixed()
    .nullable()
    .test("valid", "Choose your date of birth", (value) => !!value && dayjs(value).isValid())
    .test("past", "Date of birth cannot be in the future", (value) => !value || !dayjs(value).isAfter(dayjs())),
  changePassword: mixed(),
  password: string().when("changePassword", {
    is: true,
    then: (schema) => schema.required("Enter a new password").min(8, "Password must be at least 8 characters"),
    otherwise: (schema) => schema,
  }),
  confirmPassword: string().when("changePassword", {
    is: true,
    then: (schema) => schema.oneOf([ref("password")], "Passwords do not match"),
    otherwise: (schema) => schema,
  }),
});

const fromUser = (user) => ({
  firstname: user?.firstname ?? "",
  lastname: user?.lastname ?? "",
  username: user?.username ?? "",
  email: user?.email ?? "",
  phonenumber: user?.phonenumber ?? "",
  dateofbirth: user?.dateofbirth ? dayjs(user.dateofbirth) : null,
  changePassword: false,
  password: "",
  confirmPassword: "",
});

const UpdateUserProfile = () => {
  const { user, updateAccessToken } = useContext(UserContext);
  const [searchParams, setSearchParams] = useSearchParams();
  const open = Boolean(searchParams.get("e_p"));

  const queryClient = useQueryClient();
  const [profileImage, setProfileImage] = useState(null);
  const { schoolSessionDispatch } = useContext(SchoolSessionContext);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setError,
    formState: { errors },
  } = useForm({ resolver: yupResolver(schema), defaultValues: fromUser(user) });

  // start from what is saved each time the dialog opens (or the account changes)
  useEffect(() => {
    if (open) reset(fromUser(user));
    setProfileImage(user?.profile);
  }, [open, user, reset]);

  const changePassword = watch("changePassword");

  const { mutate, isPending } = useMutation({ mutationFn: putUser });

  const handleClose = () => {
    setSearchParams((params) => {
      params.delete("e_p");
      return params;
    });
  };

  const onSubmit = (values) => {
    // only what this dialog edits: the sign-in token's other claims are not sent back
    const details = {
      _id: user?.id,
      firstname: values.firstname,
      lastname: values.lastname,
      email: values.email,
      phonenumber: values.phonenumber,
      dateofbirth: dayjs(values.dateofbirth).format("L"),
    };
    if (values.changePassword) details.password = values.password;

    mutate(details, {
      onSettled: () => {
        queryClient.invalidateQueries({ queryKey: ["user"] });
      },
      onSuccess: (data) => {
        updateAccessToken(data?.token);
        schoolSessionDispatch(alertSuccess("Changes Saved!!!"));
        handleClose();
      },
      onError: (error) => {
        setError("root.server", { type: "server", message: thrownMessage(error) });
        schoolSessionDispatch(alertError(error));
      },
    });
  };

  const changeProfile = useMutation({ mutationFn: uploadProfileImage });
  const uploadProfile = (e) => {
    const profile = e.target?.files?.[0];
    if (!profile) return;
    const problem = imageProblem(profile, { maxBytes: 5 * 1024 * 1024, label: "photo" });
    if (problem) {
      schoolSessionDispatch(alertError(problem));
      e.target.value = "";
      return;
    }

    changeProfile.mutate(
      { _id: user?.id, profile, type: "users", user: true },
      {
        onSuccess: (data) => {
          updateAccessToken(data?.token);
          schoolSessionDispatch(alertSuccess("Profile Updated!"));
          setProfileImage(URL.createObjectURL(profile));
        },
        onError: (error) => {
          schoolSessionDispatch(alertError(error));
        },
        onSettled: () => {
          e.target.value = "";
        },
      }
    );
  };

  const field = (name, label, extra = {}) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <TextField
          {...field}
          label={label}
          fullWidth
          size="small"
          error={!!errors[name]}
          helperText={errors[name]?.message}
          {...extra}
        />
      )}
    />
  );

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <CustomDialogTitle title="Edit Account" onClose={handleClose} />

      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent sx={{ p: 0 }}>
          <Stack padding={2} spacing={2}>
            {errors.root?.server && (
              <Alert severity="error">{errors.root.server.message}</Alert>
            )}
            <Stack alignSelf="center">
              <CustomImageChooser handleImageUpload={uploadProfile}>
                {changeProfile.isPending ? (
                  <div className="spinner"></div>
                ) : (
                  <Avatar
                    srcSet={profileImage}
                    sx={{ width: 100, height: 100, alignSelf: "center" }}
                  />
                )}
              </CustomImageChooser>
            </Stack>

            <Typography variant="body2" color="primary.main" sx={{ fontWeight: "bold" }}>
              Personal information
            </Typography>

            {field("firstname", "Firstname")}
            {field("lastname", "Lastname")}
            {field("username", "Username", { slotProps: { input: { readOnly: true } } })}
            <Controller
              name="dateofbirth"
              control={control}
              render={({ field }) => (
                <CustomDatePicker
                  label="Date of Birth"
                  date={field.value}
                  setDate={field.onChange}
                  disableFuture={true}
                  error={!!errors.dateofbirth}
                  helperText={errors.dateofbirth?.message}
                />
              )}
            />
            {field("email", "Email")}
            {field("phonenumber", "Telephone No.", { type: "tel", inputMode: "tel" })}

            <Controller
              name="changePassword"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={!!field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                      color="primary"
                    />
                  }
                  label="Update Password"
                />
              )}
            />
            {changePassword && (
              <CustomFormControl>
                {field("password", "Password", { type: "password", autoComplete: "new-password" })}
                {field("confirmPassword", "Confirm Password", { type: "password", autoComplete: "new-password" })}
              </CustomFormControl>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button type="submit" loading={isPending} variant="contained" color="primary">
            Save Changes
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default UpdateUserProfile;
