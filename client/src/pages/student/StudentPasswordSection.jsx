import { useEffect, useState, useContext } from "react";
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { KeyRounded, VisibilityOffRounded, VisibilityRounded } from "@mui/icons-material";
import { useMutation } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { boolean, object, ref, string } from "yup";
import CustomDialogTitle from "@/components/dialog/CustomDialogTitle";
import ChipItem from "@/components/list/ChipItem";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { alertError, alertSuccess } from "@/context/actions/globalAlertActions";
import { setStudentPassword } from "@/api/studentAPI";
import { thrownMessage } from "@/lib/formErrors";

export const studentPasswordSchema = object().shape({
  password: string()
    .required("Required*")
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be at most 128 characters"),
  confirmPassword: string()
    .required("Required*")
    .oneOf([ref("password"), null], "Passwords do not match"),
  mustChange: boolean(),
});

const EMPTY = { password: "", confirmPassword: "", mustChange: true };

/** Administrators only: set a student's sign-in password by hand. */
function StudentPasswordSection({ student }) {
  const { schoolSessionDispatch } = useContext(SchoolSessionContext);
  const [open, setOpen] = useState(false);
  const [show, setShow] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm({ resolver: yupResolver(studentPasswordSchema), defaultValues: EMPTY });

  // A password must not stay in the form once the dialog is closed
  useEffect(() => {
    if (!open) {
      reset(EMPTY);
      setShow(false);
    }
  }, [open, reset]);

  const { mutate, isPending } = useMutation({ mutationFn: setStudentPassword });
  const close = () => setOpen(false);

  const onSubmit = ({ password, mustChange }) => {
    clearErrors("root.server");
    mutate(
      { id: student?._id, password, mustChange },
      {
        onSuccess: (message) => {
          schoolSessionDispatch(alertSuccess(message));
          close();
        },
        onError: (error) => {
          setError("root.server", { type: "server", message: thrownMessage(error) });
          schoolSessionDispatch(alertError(error));
        },
      }
    );
  };

  const field = (name, label, props = {}) => (
    <Controller
      name={name}
      control={control}
      render={({ field: f }) => (
        <TextField
          {...f}
          type={show ? "text" : "password"}
          label={label}
          fullWidth
          size="small"
          autoComplete="new-password"
          error={!!errors[name]}
          helperText={errors[name]?.message}
          {...props}
        />
      )}
    />
  );

  return (
    <>
      <ChipItem divider={true} label="Sign-in Password" icon={<KeyRounded />} />
      <Typography variant="body2" color="text.secondary" py={1}>
        If a student cannot sign in or cannot use the emailed reset code, you can set a new
        password for them here.
      </Typography>
      <Box sx={{ display: "flex", justifyContent: "flex-end", py: 1 }}>
        <Button variant="outlined" startIcon={<KeyRounded />} onClick={() => setOpen(true)}>
          Set Password
        </Button>
      </Box>

      <Dialog open={open} maxWidth="xs" fullWidth onClose={close}>
        <CustomDialogTitle title="Set Student Password" onClose={close} />
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogContent sx={{ p: 1 }}>
            <Stack padding={2} spacing={1.5}>
              <Typography variant="body2">
                New password for <strong>{student?.fullName || student?.indexnumber}</strong>.
              </Typography>
              {errors.root?.server && (
                <Alert severity="error" role="alert">
                  {errors.root.server.message}
                </Alert>
              )}
              {field("password", "New Password", {
                slotProps: {
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label={show ? "Hide passwords" : "Show passwords"}
                          edge="end"
                          size="small"
                          onClick={() => setShow((v) => !v)}
                        >
                          {show ? <VisibilityOffRounded /> : <VisibilityRounded />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                },
              })}
              {field("confirmPassword", "Confirm Password")}
              <Controller
                name="mustChange"
                control={control}
                render={({ field: f }) => (
                  <FormControlLabel
                    control={<Checkbox checked={!!f.value} onChange={(e) => f.onChange(e.target.checked)} />}
                    label="Ask the student to choose a new password when they next sign in"
                  />
                )}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={close}>Cancel</Button>
            <Button type="submit" variant="contained" disabled={isPending}>
              {isPending ? "Saving..." : "Set Password"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  );
}

export default StudentPasswordSection;
