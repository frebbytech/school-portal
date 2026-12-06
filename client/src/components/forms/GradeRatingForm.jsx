import React from "react";
import { Alert, Autocomplete, Button, Stack, TextField } from "@mui/material";
import { Controller, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { v4 as uuid } from "uuid";
import { gradesValidationSchema } from "@/config/validationSchema";
import { GRADES, REMARKS } from "@/mockup/columns/sessionColumns";
import { overlapProblem } from "@/lib/gradeRatings";

const blank = { lowestMark: "", highestMark: "", grade: "", remarks: "" };

// One mark range with its grade and remark. `existing` is the list so far (used to refuse
// ranges that overlap); `onAdd(rating)` is called with a valid row, which gets an `id`.
const GradeRatingForm = ({ existing = [], onAdd, buttonProps = {} }) => {
  const {
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({ resolver: yupResolver(gradesValidationSchema), defaultValues: blank });

  const submit = (values) => {
    // a row with the same grade letter replaces itself, so it does not clash with its old self
    const problem = overlapProblem(values, existing, values.grade);
    if (problem) {
      setError("root.server", { type: "manual", message: problem });
      return;
    }
    onAdd({ ...values, id: uuid() });
    reset(blank);
  };

  const number = (name, label) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <TextField
          {...field}
          label={label}
          type="number"
          inputMode="numeric"
          size="small"
          fullWidth
          error={!!errors[name]}
          helperText={errors[name]?.message}
        />
      )}
    />
  );

  const choice = (name, label, options) => (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <Autocomplete
          freeSolo
          fullWidth
          options={options}
          getOptionLabel={(option) => option || ""}
          value={field.value}
          onChange={(_, value) => field.onChange(value ?? "")}
          onInputChange={(_, value) => field.onChange(value ?? "")}
          renderInput={(params) => (
            <TextField
              {...params}
              label={label}
              size="small"
              error={!!errors[name]}
              helperText={errors[name]?.message}
            />
          )}
        />
      )}
    />
  );

  return (
    <form
      noValidate
      onSubmit={(e) => {
        // the dialogs are not inside another form, but keep Enter from bubbling anyway
        e.stopPropagation();
        handleSubmit(submit)(e);
      }}
    >
      <Stack spacing={1}>
        {errors.root?.server && <Alert severity="warning">{errors.root.server.message}</Alert>}
        <Stack direction={{ xs: "column", md: "row" }} alignItems="flex-start" spacing={1}>
          {number("lowestMark", "Lowest Mark")}
          {number("highestMark", "Highest Mark")}
          {choice("grade", "Grade", GRADES)}
          {choice("remarks", "Remarks", REMARKS)}
          <Button type="submit" variant="outlined" {...buttonProps}>
            Add
          </Button>
        </Stack>
      </Stack>
    </form>
  );
};

export default GradeRatingForm;
