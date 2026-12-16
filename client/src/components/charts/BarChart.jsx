import "@/lib/chartSetup";
import React, { useEffect, useState } from "react";
import { Bar } from "react-chartjs-2";
import Box from "@mui/material/Box";
import _ from "lodash";
import { useMediaQuery, useTheme } from "@mui/material";
const LineChart = ({ data }) => {
  const theme = useTheme();
  const matches = useMediaQuery(theme.breakpoints.down("md"));
  const [labels, setLabels] = useState([]);
  const [dataset, setDataset] = useState([]);

  useEffect(() => {
    if (data) {
      setLabels(_.map(data, "term"));
      setDataset(_.map(data, "student"));
    }
  }, [data]);

  return (
    // <Card>
    //   <CardContent>
    <Box
      sx={{
        minWidth: 100,
        width: "100%",
        height: matches ? 200 : 400,
      }}
    >
      <Bar
        data={{
          labels,
          datasets: [
            {
              label: "No of Students",
              data: dataset,
              backgroundColor: [" rgb(0, 159, 183)", "rgb(245, 158, 11)"],
              barThickness: 10,
              borderRadius: 10,
            },
          ],
        }}
        options={{
          responsive: true,
          maintainAspectRatio: false,
          layout: {
            padding: 2,
            autoPadding: true,
          },
          scales: {
            x: {
              ticks: {
                // display: false,
              },
              grid: {
                // display: false,
              },
            },
            y: {
              ticks: {
                // display: false,
              },
              grid: {
                // display: false,
              },
            },
          },
          plugins: {
            legend: {
              // display: false,
            },
          },
        }}
      />
    </Box>
    //   </CardContent>
    // </Card>
  );
};

export default LineChart;
