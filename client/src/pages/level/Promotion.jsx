import React, { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { ArrowDownward, ArrowUpward, Delete } from "@mui/icons-material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import CustomTitle from "@/components/custom/CustomTitle";
import QueryError from "@/components/QueryError";
import { getAllTerms } from "@/api/termAPI";
import { getClassOrder, previewPromotion, promoteStudents, saveClassOrder } from "@/api/levelAPI";
import { thrownMessage } from "@/lib/formErrors";
import {
  actionLabel,
  actionsFor,
  buildChoices,
  classesWithoutFee,
  countChoices,
  defaultAction,
  feeNote,
  missingFromOrder,
  money,
  moveItem,
  owingOfChoices,
  summaryText,
} from "@/lib/promotionView";

// ---- Step 1: the order classes move up in -------------------------------------------

function ClassOrder() {
  const queryClient = useQueryClient();
  const saved = useQuery({ queryKey: ["class-order"], queryFn: getClassOrder });
  const [draft, setDraft] = useState(null); // null = show what is saved
  const [newName, setNewName] = useState("");
  const order = draft ?? saved.data?.order ?? [];

  const save = useMutation({
    mutationFn: saveClassOrder,
    onSuccess: (order) => {
      queryClient.setQueryData(["class-order"], (old) => ({ known: old?.known || [], order }));
      setDraft(null);
    },
  });

  const add = (name) => {
    const text = name.trim();
    if (text) setDraft([...order, text]);
    setNewName("");
  };
  const missing = missingFromOrder(order, saved.data?.known || []);

  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6">1. Class order</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          List the classes from lowest to highest. Students of a class move to the one below it in this list (class
          A stays A); students of the last class graduate.
        </Typography>

        {saved.isError && <QueryError error={saved.error} onRetry={saved.refetch} what="the class order" />}
        {save.isError && <Alert severity="error" role="alert" sx={{ mb: 2 }}>{thrownMessage(save.error, "Could not save the class order.")}</Alert>}

        <Stack spacing={1} component="ol" sx={{ pl: 3, m: 0 }}>
          {order.map((name, i) => (
            <Stack key={name} component="li" direction="row" alignItems="center" spacing={1}>
              <Typography sx={{ flex: 1 }}>{name}</Typography>
              <IconButton size="small" aria-label={`Move ${name} up`} disabled={i === 0} onClick={() => setDraft(moveItem(order, i, -1))}>
                <ArrowUpward fontSize="small" />
              </IconButton>
              <IconButton size="small" aria-label={`Move ${name} down`} disabled={i === order.length - 1} onClick={() => setDraft(moveItem(order, i, 1))}>
                <ArrowDownward fontSize="small" />
              </IconButton>
              <IconButton size="small" aria-label={`Remove ${name}`} onClick={() => setDraft(order.filter((n) => n !== name))}>
                <Delete fontSize="small" />
              </IconButton>
            </Stack>
          ))}
          {!saved.isPending && order.length === 0 && <Typography color="text.secondary">No classes in the order yet.</Typography>}
        </Stack>

        {missing.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" color="text.secondary">Classes your school has used that are not in the order yet (click to add at the end):</Typography>
            <Stack direction="row" spacing={1} sx={{ mt: 1, flexWrap: "wrap", gap: 1 }}>
              {missing.map((name) => (
                <Chip key={name} label={name} onClick={() => add(name)} />
              ))}
            </Stack>
          </Box>
        )}

        <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ mt: 2 }}>
          <TextField
            size="small"
            label="Add a class"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add(newName))}
          />
          <Button onClick={() => add(newName)} disabled={!newName.trim()}>Add</Button>
          <Box sx={{ flex: 1 }} />
          <Button variant="contained" disabled={!draft || save.isPending} onClick={() => save.mutate(order)}>
            {save.isPending ? "Saving..." : "Save order"}
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}

// ---- Step 2: promote ------------------------------------------------------------------

function Promote({ terms }) {
  const queryClient = useQueryClient();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [picked, setPicked] = useState({});
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState(null);

  const fromTerm = terms.find((t) => t._id === from);
  const toTerm = terms.find((t) => t._id === to);
  const request = fromTerm && toTerm && from !== to
    ? { fromSession: fromTerm.sessionId, fromTerm: fromTerm._id, toSession: toTerm.sessionId, toTerm: toTerm._id }
    : null;

  const preview = useQuery({
    queryKey: ["promotion-preview", from, to],
    queryFn: () => previewPromotion(request),
    enabled: !!request,
    refetchOnWindowFocus: false,
  });
  const classes = preview.data?.classes || [];
  const choices = buildChoices(classes, picked);
  const counts = countChoices(choices);
  const noFee = classesWithoutFee(classes, choices);
  const owing = owingOfChoices(classes, choices);

  const run = useMutation({
    mutationFn: () => promoteStudents({ terms: request, choices }),
    onSuccess: (data) => {
      setResult(data);
      setAsking(false);
      setPicked({});
      queryClient.invalidateQueries({ queryKey: ["promotion-preview"] });
      queryClient.invalidateQueries({ queryKey: ["students-page"] });
    },
  });

  const termSelect = (label, value, onChange) => (
    <TextField select size="small" label={label} value={value} onChange={(e) => { onChange(e.target.value); setResult(null); setPicked({}); }} sx={{ minWidth: 220 }}>
      {terms.map((t) => <MenuItem key={t._id} value={t._id}>{t.name}</MenuItem>)}
    </TextField>
  );

  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6">2. Promote students</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Choose the term the students are leaving and the new term they move into. The new term must already have its
          classes. Repeaters stay in the class of the same name. Old classes keep their records.
        </Typography>

        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          {termSelect("From term", from, setFrom)}
          {termSelect("Into term", to, setTo)}
        </Stack>
        {from && from === to && <Alert severity="warning" sx={{ mt: 2 }}>Choose a different term to promote into.</Alert>}

        {preview.isError && <QueryError error={preview.error} onRetry={preview.refetch} what="the classes" />}
        {result && <Alert severity="success" sx={{ mt: 2 }}>{summaryText(result)}.</Alert>}

        {classes.map((cls) => {
          const options = actionsFor(cls);
          const open = cls.students.filter((s) => !s.placedIn);
          return (
            <Box key={cls.levelId} sx={{ mt: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                {cls.levelName} ({cls.students.length})
              </Typography>
              {(cls.promoteTo || cls.repeatTo) && (
                <Typography variant="body2" color="text.secondary">
                  {[cls.promoteTo && `${cls.promoteTo.name}: ${feeNote(cls.promoteTo)}`, cls.repeatTo && `${cls.repeatTo.name}: ${feeNote(cls.repeatTo)}`].filter(Boolean).join(" · ")}
                  {cls.owing?.total > 0 && ` · ${cls.owing.students} student(s) owe ${money(cls.owing.total)} from earlier terms`}
                </Typography>
              )}
              {cls.problem && <Alert severity="warning" sx={{ my: 1 }}>{cls.problem}{options.length ? " Students can still repeat." : " Fix this, then come back."}</Alert>}
              {cls.students.length === 0 ? (
                <Typography color="text.secondary">No active students.</Typography>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Student</TableCell>
                      <TableCell>Student ID</TableCell>
                      <TableCell>Owes</TableCell>
                      <TableCell sx={{ minWidth: 220 }}>What happens</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {cls.students.map((s) => (
                      <TableRow key={s._id}>
                        <TableCell>{s.fullName}</TableCell>
                        <TableCell>{s.indexnumber}</TableCell>
                        <TableCell>{s.owing > 0 ? money(s.owing) : "—"}</TableCell>
                        <TableCell>
                          {s.placedIn ? (
                            <Typography variant="body2" color="text.secondary">Already in {s.placedIn}</Typography>
                          ) : options.length === 0 ? (
                            <Typography variant="body2" color="text.secondary">Not available</Typography>
                          ) : (
                            <Select
                              size="small"
                              fullWidth
                              value={picked[s._id] || defaultAction(cls) || options[0]}
                              inputProps={{ "aria-label": `Action for ${s.fullName}` }}
                              onChange={(e) => setPicked({ ...picked, [s._id]: e.target.value })}
                            >
                              {options.map((a) => <MenuItem key={a} value={a}>{actionLabel(a, cls)}</MenuItem>)}
                            </Select>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {open.length === 0 && cls.students.length > 0 && <Typography variant="caption" color="text.secondary">Everyone here is already placed.</Typography>}
            </Box>
          );
        })}

        {classes.length > 0 && (
          <Stack direction="row" justifyContent="flex-end" sx={{ mt: 3 }}>
            <Button variant="contained" disabled={choices.length === 0} onClick={() => setAsking(true)}>
              Review and confirm
            </Button>
          </Stack>
        )}
      </CardContent>

      <Dialog open={asking} onClose={() => !run.isPending && setAsking(false)} fullWidth maxWidth="xs">
        <DialogTitle>Confirm promotion</DialogTitle>
        <DialogContent>
          <DialogContentText component="div">
            Moving into {toTerm?.name}:
            <ul>
              <li>{counts.promote} promoted</li>
              <li>{counts.repeat} repeating</li>
              <li>{counts.graduate} graduating (their accounts are deactivated, never deleted)</li>
            </ul>
            Old classes keep their lists, scores and registers. Students already placed in the new term are left alone.
            {noFee.length > 0 && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                No fee is set for {noFee.join(", ")} in the new term. Students will be placed there with nothing to pay until it is set.
              </Alert>
            )}
            {owing.moving.students > 0 && (
              <Alert severity="info" sx={{ mt: 2 }}>
                {owing.moving.students} student(s) moving on still owe {money(owing.moving.total)} from earlier terms. It stays on their old records and is added to what they owe in the new term.
              </Alert>
            )}
            {owing.leaving.students > 0 && (
              <Alert severity="warning" sx={{ mt: 2 }}>
                {owing.leaving.students} graduating student(s) still owe {money(owing.leaving.total)}. Their accounts are deactivated, but the debt stays on record.
              </Alert>
            )}
          </DialogContentText>
          {run.isError && <Alert severity="error" role="alert" sx={{ mt: 2 }}>{thrownMessage(run.error, "Promotion failed. Nothing was changed.")}</Alert>}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAsking(false)} disabled={run.isPending}>Cancel</Button>
          <Button variant="contained" onClick={() => run.mutate()} disabled={run.isPending}>
            {run.isPending ? "Promoting..." : "Promote students"}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
}

// An administrator's end-of-year tool: the class order, then moving students up.
function Promotion() {
  const terms = useQuery({ queryKey: ["previous-sessions", "promotion"], queryFn: () => getAllTerms("dropdown") });

  return (
    <Stack spacing={3}>
      <CustomTitle title="Promotion" subtitle="Move students up a class at the end of the year" color="primary.main" />
      {terms.isError && <QueryError error={terms.error} onRetry={terms.refetch} what="the terms" />}
      <ClassOrder />
      <Promote terms={terms.data || []} />
    </Stack>
  );
}

export default Promotion;
