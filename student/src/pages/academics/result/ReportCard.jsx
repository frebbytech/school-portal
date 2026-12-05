import React, { useRef } from "react";
import { Stack, Button } from "@mui/material";
import { PrintRounded } from "@mui/icons-material";
import { useReactToPrint } from "react-to-print";
import { useAuth } from "@/context/AuthProvider";
import TerminalReport2 from "@/components/reportcards/report-card-2";
import TerminalReport1 from "@/components/reportcards/report-card-1";
import FitToWidth from "@/components/FitToWidth";
import { REPORT_CARD_PAGE_STYLE } from "@/lib/reportCardPrint";
import { scoreLimits } from "@/lib/resultView";

function ReportCard({ student, style }) {
  const componentRef = useRef();
  const { school_info } = useAuth();

  const session = student?.session;
  const { classMax: classScorePreference, examsMax: examsScorePreference } = scoreLimits(session);

  const reactToPrintFn = useReactToPrint({
    documentTitle: `${student?.fullName}-${student?.level}`,
    contentRef: componentRef,
    pageStyle: REPORT_CARD_PAGE_STYLE,
  });
  return (
    <FitToWidth naturalWidth={830}>
      <Stack
        className="report-card"
        ref={componentRef}
        spacing={1}
        sx={{
          ...style,
          width: "8.3in",
          minHeight: "11.7in",
          margin: "0 auto",
          padding: "16px",
          border: "1px solid lightgray",
          position: "relative",
          background: ` linear-gradient(
            rgba(255, 255, 255, 0.96),
            rgba(255, 255, 255, 0.96)
          ),
          url("${school_info?.badge}")`,
          mb: 1,
          overflowX: "auto",
          fontSize: "12px",
        }}
        // style={style}
      >
        <Button
          className="print-btn"
          variant="text"
          startIcon={<PrintRounded />}
          sx={{
            position: "absolute",
            top: 3,
            right: 3,
            zIndex: 999,
          }}
          onClick={() => reactToPrintFn()}
        >
          Print
        </Button>

        {session?.report?.template === "template2" ? (
          <TerminalReport2
            student={student}
            classScore={classScorePreference}
            examsScore={examsScorePreference}
            ratings={student?.gradingSystem}
          />
        ) : (
          <TerminalReport1
            student={student}
            classScore={classScorePreference}
            examsScore={examsScorePreference}
            ratings={student?.gradingSystem}
          />
        )}
      </Stack>
    </FitToWidth>
  );
}

export default ReportCard;
