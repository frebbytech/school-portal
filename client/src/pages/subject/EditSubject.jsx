import React, { useContext, useEffect } from "react";

import {
  Alert,
  Stack,
  Dialog,
  DialogContent,
  DialogActions,
  TextField,
  Checkbox,
  FormControlLabel,
  Button,
} from "@mui/material";
import { Controller, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { boolean, object, string } from "yup";
import CustomDialogTitle from "@/components/dialog/CustomDialogTitle";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { putSubject } from "@/api/subjectAPI";
import { alertError, alertSuccess } from "@/context/actions/globalAlertActions";
import { thrownMessage } from "@/lib/formErrors";

const schema = object({
  isCore: boolean(),
  code: string().trim().max(20, "Use 20 characters or fewer"),
  name: string(),
});

const toForm = (data) => ({
  isCore: Boolean(data?.isCore),
  code: data?.code ?? "",
  name: data?.name ?? "",
});

function EditSubject() {
  const {
    schoolSessionState: {
      editSubject: { open, data },
    },
    schoolSessionDispatch,
  } = useContext(SchoolSessionContext);
  const queryClient = useQueryClient();

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({ resolver: yupResolver(schema), defaultValues: toForm(data) });

  // a different subject, or the dialog opened again: start from what is saved
  useEffect(() => {
    if (open) reset(toForm(data));
  }, [open, data, reset]);

  const { mutate, isPending } = useMutation({ mutationFn: putSubject });

  const handleCloseDialog = () => {
    schoolSessionDispatch({
      type: "editSubject",
      payload: { open: false, data: {} },
    });
  };

  const onSubmit = (values) => {
    // the name is shown but not editable: send it back unchanged with the rest of the record
    mutate(
      { ...data, isCore: values.isCore, code: values.code },
      {
        onSettled: () => {
          queryClient.invalidateQueries({ queryKey: ["subjects"] });
        },
        onSuccess: (response) => {
          schoolSessionDispatch(alertSuccess(response));
          handleCloseDialog();
        },
        onError: (error) => {
          setError("root.server", { type: "server", message: thrownMessage(error) });
          schoolSessionDispatch(alertError(error));
        },
      }
    );
  };

  return (
    <Dialog open={!!open} onClose={handleCloseDialog} fullWidth maxWidth="xs">
      <CustomDialogTitle title="Edit Subject" onClose={handleCloseDialog} />
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent>
          <Stack spacing={2} paddingY={2}>
            {errors.root?.server && (
              <Alert severity="error">{errors.root.server.message}</Alert>
            )}
            <Controller
              name="isCore"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  sx={{ alignSelf: "flex-end" }}
                  label="Core Subject"
                  control={
                    <Checkbox
                      checked={!!field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                    />
                  }
                />
              )}
            />
            <Controller
              name="code"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Code"
                  size="small"
                  error={!!errors.code}
                  helperText={errors.code?.message}
                />
              )}
            />
            <Controller
              name="name"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Name"
                  size="small"
                  slotProps={{ input: { readOnly: true } }}
                />
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ padding: 2 }}>
          <Button type="submit" loading={isPending} disabled={!isDirty} variant="contained">
            {isPending ? "Saving" : "Save Changes"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

export default EditSubject;
