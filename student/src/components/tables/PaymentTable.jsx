import React from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from "@mui/material";
import { formatDate } from "@/lib/dates";
import { currencyFormatter } from "@/config/currencyFormatter";

const PaymentTable = ({ payments = [] }) => {
  return (
    <TableContainer component={Paper} sx={{ maxHeight: 500, overflow: "auto" }}>
      <Table stickyHeader>
        <TableHead>
          <TableRow>
            <TableCell>Date of Issue</TableCell>
            <TableCell>Amount Paid (GHS)</TableCell>
            <TableCell>Outstanding (GHS)</TableCell>
            <TableCell>Balance (GHS)</TableCell>
            <TableCell>Issuer</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {payments.map((payment, index) => (
            <TableRow key={index}>
              <TableCell>
                {formatDate(payment?.date || payment?.createdAt, "Do MMM, YYYY h:mm A")}
              </TableCell>
              <TableCell>{currencyFormatter(payment?.paid)}</TableCell>
              <TableCell>
                {currencyFormatter(payment?.outstanding || 0)}
              </TableCell>
              <TableCell>{currencyFormatter(payment?.balance || 0)}</TableCell>
              <TableCell sx={{ textTransform: "capitalize" }}>
                {payment?.issuerName}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

export default PaymentTable;
