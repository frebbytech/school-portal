import React, { useContext } from "react";
import { addExamsScoreValidationSchema } from "@/config/validationSchema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { generateCustomGrade } from "@/config/generateCustomGrade";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { updateExams } from "@/api/ExaminationAPI";
import { alertError, alertSuccess } from "@/context/actions/globalAlertActions";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Alert, Dialog, DialogContent, Stack, TextField } from "@mui/material";
import { thrownMessage } from "@/lib/formErrors";
import Button from "@mui/material/Button";
import CustomDialogTitle from "@/components/dialog/CustomDialogTitle";
import { useParams, useSearchParams } from "react-router-dom";
import { UserContext } from "@/context/providers/UserProvider";
import _ from "lodash";

function AddStudentRecord() {
  const { session } = useContext(UserContext);
  const [searchParams] = useSearchParams();
  const { levelId } = useParams();

  const scorePreference = session?.exams?.scorePreference?.split("/");
  const classScorePreference = !_.isUndefined(scorePreference)
    ? scorePreference[0]
    : 50;
  const examsScorePreference = !_.isUndefined(scorePreference)
    ? scorePreference[1]
    : 50;

  const {
    schoolSessionState: {
      addStudentResults: { open, data, grade },
    },
    schoolSessionDispatch,
  } = useContext(SchoolSessionContext);
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: updateExams,
  });

  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm({
    resolver: yupResolver(
      addExamsScoreValidationSchema(classScorePreference, examsScorePreference)
    ),
    defaultValues: {
      _id: data?.course?._id ?? "",
      subject: data?.course?.subject ?? "",
      classScore: data?.course?.classScore ?? "",
      examsScore: data?.course?.examsScore ?? "",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        _id: data?.course?._id ?? "",
        subject: data?.course?.subject ?? "",
        classScore: data?.course?.classScore ?? "",
        examsScore: data?.course?.examsScore ?? "",
      });
    }
  }, [open, data, reset]);
  const onSubmit = (values) => {
    const total = Number(values.classScore) + Number(values.examsScore);
    const summary = generateCustomGrade(total, grade?.ratings);

    const result = {
      session: {
        examsId: data?._id,
      },
      scores: [
        {
          _id: data?.course?._id,
          subject: values?.subject,
          classScore: values?.classScore,
          examsScore: values?.examsScore,

          ...summary,
        },
      ],
    };

    mutate(result, {
      onSettled: () => {
        queryClient.invalidateQueries({
          queryKey: ["subject-score", levelId, searchParams.get("_id")],
        });
      },
      onSuccess: (data) => {
        schoolSessionDispatch(alertSuccess(data));
        handleClose();
      },
      onError: (error) => {
        setError("root.server", { type: "server", message: thrownMessage(error) });
        schoolSessionDispatch(alertError(error));
      },
    });
  };

  const handleClose = () => {
    schoolSessionDispatch({
      type: "addStudentResults",
      payload: {
        open: false,
        data: {
          _id: "",
          level: "",
          classScore: "",
          examsScore: "",
          totalScore: "",
          grade: "",
          remarks: "",
        },
        grade,
      },
    });
  };

  const scoreField = (name, label, max) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <TextField
          {...field}
          type="number"
          label={label}
          size="small"
          slotProps={{ htmlInput: { min: 0, max, step: "any" } }}
          error={!!errors[name]}
          helperText={errors[name]?.message ?? `0 to ${max}`}
        />
      )}
    />
  );

  return (
    <Dialog open={!!open} onClose={handleClose} fullWidth maxWidth="xs">
      <CustomDialogTitle title="Add Record" onClose={handleClose} />
      <DialogContent>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <Stack spacing={2} paddingY={2}>
            {errors.root?.server && (
              <Alert severity="error">{errors.root.server.message}</Alert>
            )}
            <Controller
              name="subject"
              control={control}
              render={({ field }) => (
                <TextField {...field} label="Subject" size="small" disabled />
              )}
            />
            {scoreField("classScore", "Class Score", classScorePreference)}
            {scoreField("examsScore", "Exams Score", examsScorePreference)}
            <Button
              type="submit"
              loading={isPending}
              variant="contained"
              disabled={!isDirty}
            >
              Save Record
            </Button>
          </Stack>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default AddStudentRecord;
