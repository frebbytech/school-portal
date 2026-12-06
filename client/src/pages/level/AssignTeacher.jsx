import React, { use, useEffect } from "react";
import {
  Alert,
  Stack,
  Dialog,
  DialogContent,
  DialogActions,
  TextField,
  Autocomplete,
  Button,
} from "@mui/material";
import { Controller, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { object, string } from "yup";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { alertError, alertSuccess } from "@/context/actions/globalAlertActions";
import { assignTeacherLevel } from "@/api/levelAPI";
import CustomDialogTitle from "@/components/dialog/CustomDialogTitle";
import { getAllTeachers } from "@/api/teacherAPI";
import QueryError from "@/components/QueryError";
import { thrownMessage } from "@/lib/formErrors";
import { useParams, useSearchParams } from "react-router-dom";
import Swal from "sweetalert2";

const schema = object({
  teacher: object({ _id: string(), fullname: string() })
    .nullable()
    .required("Choose a teacher")
    .test("chosen", "Choose a teacher", (value) => !!value?._id),
});

const AssignTeacher = ({ levelName }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { id } = useParams();
  const open = Boolean(searchParams.get("_at"));

  const queryClient = useQueryClient();
  const { schoolSessionDispatch } = use(SchoolSessionContext);

  const teachers = useQuery({
    queryKey: ["teachers"],
    queryFn: () => getAllTeachers(),
    enabled: open,
    // only active teachers can be given a class (the server refuses the others)
    select: (list) =>
      list
        ?.filter((teacher) => teacher?.active !== false)
        .map((teacher) => ({ _id: teacher?._id, fullname: teacher?.fullname })),
  });

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { teacher: null },
  });

  useEffect(() => {
    if (open) reset({ teacher: null });
  }, [open, reset]);

  const { mutate, isPending } = useMutation({
    mutationFn: assignTeacherLevel,
  });

  const handleClose = () => {
    setSearchParams((params) => {
      params.delete("_at");
      return params;
    });
  };

  const onSubmit = (values) => {
    Swal.fire({
      title: "Assign Teacher",
      text: `Assign ${levelName} to ${values.teacher?.fullname}?`,
      showCancelButton: true,
      backdrop: false,
    }).then(({ isConfirmed }) => {
      if (!isConfirmed) return;
      mutate(
        { _id: id, teacher: values.teacher?._id },
        {
          onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ["level", id] });
          },
          onSuccess: () => {
            schoolSessionDispatch(alertSuccess("Assignment done!"));
            handleClose();
          },
          onError: (error) => {
            setError("root.server", { type: "server", message: thrownMessage(error) });
            schoolSessionDispatch(alertError(error));
          },
        }
      );
    });
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="xs">
      <CustomDialogTitle
        title={`Assign Teacher to ${levelName}`}
        onClose={handleClose}
      />
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent sx={{ p: 1 }}>
          <Stack spacing={2} paddingY={2}>
            {errors.root?.server && (
              <Alert severity="error">{errors.root.server.message}</Alert>
            )}
            {teachers.isError && (
              <QueryError error={teachers.error} onRetry={teachers.refetch} what="the teachers" />
            )}
            <Controller
              name="teacher"
              control={control}
              render={({ field }) => (
                <Autocomplete
                  options={teachers.data ?? []}
                  loading={teachers.isPending}
                  isOptionEqualToValue={(option, value) => option?._id === value?._id}
                  getOptionLabel={(option) => option?.fullname || ""}
                  value={field.value}
                  onChange={(_, value) => field.onChange(value)}
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Choose Teacher"
                      size="small"
                      error={!!errors.teacher}
                      helperText={errors.teacher?.message}
                    />
                  )}
                />
              )}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ padding: 2 }}>
          <Button color="secondary" disabled={isPending} variant="outlined" onClick={handleClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isPending} variant="contained">
            Assign Teacher
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default AssignTeacher;
