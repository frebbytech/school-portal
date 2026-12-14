import React, { use, useState } from "react";
import PropTypes from "prop-types";
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Swal from "sweetalert2";
import { getPublicationDetails, refreshPublicationDelivery, resendFailedReports } from "@/api/ExaminationAPI";
import { SchoolSessionContext } from "@/context/providers/SchoolSessionProvider";
import { publishAlert, publishFailure, STARTED_MESSAGE } from "./publishOutcome";
import { CHANNEL_LABEL, entryStatus, hasWaiting, tallyLines, visibleEntries } from "./publicationView";

// Who a publication's report cards went to, what is known about each, and what can be done:
// ask the SMS provider what happened to the texts it accepted, and send again to those that
// failed. "Accepted" only means the provider or mail server took the message; email delivery
// can never be confirmed, and the words here say so.
const PublicationDetails = ({ open, onClose, publicationId, levelId }) => {
  const queryClient = useQueryClient();
  const { schoolSessionDispatch } = use(SchoolSessionContext);
  const [showAll, setShowAll] = useState(false);
  const key = ["publication-details", publicationId];

  const details = useQuery({
    queryKey: key,
    queryFn: () => getPublicationDetails({ id: publicationId, levelId }),
    enabled: open && Boolean(publicationId && levelId),
  });

  const check = useMutation({
    mutationFn: () => refreshPublicationDelivery({ id: publicationId, levelId }),
    onSuccess: (data) => {
      if (data?.details) queryClient.setQueryData(key, data.details);
      schoolSessionDispatch(publishAlert({ severity: "info", message: data?.message || "Checked." }));
    },
    onError: (error) => schoolSessionDispatch(publishAlert(publishFailure(error))),
  });

  const resend = useMutation({
    mutationFn: () => resendFailedReports({ id: publicationId, levelId }),
    onSuccess: () => {
      schoolSessionDispatch(publishAlert({ severity: "info", message: STARTED_MESSAGE }));
      queryClient.invalidateQueries({ queryKey: ["publications"] });
      onClose();
    },
    onError: (error) => schoolSessionDispatch(publishAlert(publishFailure(error))),
  });

  const confirmResend = async () => {
    const { isConfirmed } = await Swal.fire({
      title: "Resend to failed",
      text: "Only the students whose report cards failed will be sent again. Everyone else is left alone.",
      showCancelButton: true,
      confirmButtonText: "Resend",
      backdrop: false,
    });
    if (isConfirmed) resend.mutate();
  };

  const data = details.data;
  const rows = visibleEntries(data?.entries, showAll);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="publication-details-title">
      <DialogTitle id="publication-details-title">Delivery details</DialogTitle>
      <DialogContent dividers>
        {details.isPending ? (
          <Stack alignItems="center" py={2}>
            <CircularProgress size={24} aria-label="Loading delivery details" />
          </Stack>
        ) : details.isError ? (
          <Alert severity="error">Delivery details could not be loaded. Try again later.</Alert>
        ) : !data.tracked ? (
          <Alert severity="info">Delivery details were not recorded for this send, so only the totals shown on the page are known.</Alert>
        ) : (
          <Stack spacing={1.5}>
            <Stack spacing={0.5}>
              {tallyLines(data.tally).map((line) => (
                <Typography key={line} variant="body2">
                  {line}
                </Typography>
              ))}
            </Stack>
            <FormControlLabel
              control={<Switch size="small" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />}
              label="Show everyone"
            />
            {rows.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Nobody needs attention.
              </Typography>
            ) : (
              <Table size="small" aria-label="Delivery by student">
                <TableHead>
                  <TableRow>
                    <TableCell>Student</TableCell>
                    <TableCell>Sent by</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((entry) => (
                    <TableRow key={`${entry.name}-${entry.indexnumber}-${entry.channel}`}>
                      <TableCell>{entry.name}</TableCell>
                      <TableCell>{CHANNEL_LABEL[entry.channel] || entry.channel}</TableCell>
                      <TableCell>{entryStatus(entry)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        {hasWaiting(data) && (
          <Button onClick={() => check.mutate()} disabled={check.isPending}>
            {check.isPending ? "Checking..." : "Check delivery status"}
          </Button>
        )}
        {data?.canResend && (
          <Button onClick={confirmResend} disabled={resend.isPending}>
            {resend.isPending ? "Starting..." : "Resend to failed"}
          </Button>
        )}
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

PublicationDetails.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  publicationId: PropTypes.string,
  levelId: PropTypes.string,
};

export default PublicationDetails;
