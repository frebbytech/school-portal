import React from "react";
import { Box, Typography, Card, CardContent, Stack } from "@mui/material";
import { Link, useNavigate } from "react-router-dom";
import _ from "lodash";
import { getAllEvents } from "@/api/eventAPI";
import { useQuery } from "@tanstack/react-query";
import dayjs from "@/lib/dates";
import { EventRounded  } from "@mui/icons-material";
import QueryError from "@/components/QueryError";
import EventSkeleton from "@/components/skeleton/EventSkeleton";
import { clickable } from "@/lib/a11y";

const Event = () => {
  const navigate = useNavigate();

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["events"],
    queryFn: () => getAllEvents(),
  });
  const events = Array.isArray(data) ? data : [];

  const handleOpenModal = (id) => {
    navigate(`/events/${id}`);
  };

  if (isPending) return <EventSkeleton />;
  if (isError) return <QueryError error={error} onRetry={refetch} what="the events" />;

  return (
    <Box>
      {events.length !== 0 ? (
        <>
          <Stack spacing={2} sx={{ minHeight: 400 }}>
            {_.take(events, 5).map((event) => (
              <Card
                key={event?._id}
                sx={{
                  borderTop: `2px solid #d4edda`,
                  borderRadius: 2,
                  cursor: "pointer",
                }}
                {...clickable(() => handleOpenModal(event._id))}
              >
                <CardContent>
                  <Typography variant="body1" fontWeight="bold">
                    {event.title}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {dayjs(event.createdAt).format("D MMMM, YYYY")}
                  </Typography>
                  <Typography variant="caption" display="block" mt={1}>
                    {event.caption}...
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Stack>

          {/* View More Button */}
          <Box sx={{ textAlign: "center", mt: 3 }}>
            <Link
              to="/events"
              style={{ fontSize: "12px", color: "var(--primary-color)" }}
            >
              View More
            </Link>
          </Box>
        </>
      ) : (
        <Stack
          sx={{ minHeight: 250 }}
          justifyContent="center"
          alignItems="center"
        >
          <EventRounded color="secondary" />
          <Typography variant="body2">No Events </Typography>
        </Stack>
      )}
    </Box>
  );
};

export default Event;
