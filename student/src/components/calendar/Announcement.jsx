// Announcement.tsx
import React, { useState } from "react";
import {
  Box,
  Typography,
  Card,
  Stack,
  CardContent,
  Button,
  Modal,
} from "@mui/material";
import _ from "lodash";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getAllAnnouncements } from "@/api/announcementAPI";
import dayjs from "@/lib/dates";
import { useAuth } from "@/context/AuthProvider";
import { AnnouncementRounded } from "@mui/icons-material";
import QueryError from "@/components/QueryError";
import EventSkeleton from "@/components/skeleton/EventSkeleton";

const Announcement = () => {
  const { user } = useAuth();
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ["announcements", user?._id],
    queryFn: getAllAnnouncements,
    enabled: !!user?._id,
  });
  const announcements = Array.isArray(data) ? data : [];

  const handleOpenModal = (announcement) => {
    setSelectedAnnouncement(announcement);
  };

  const handleCloseModal = () => {
    setSelectedAnnouncement(null);
  };

  if (isPending) return <EventSkeleton />;
  if (isError) return <QueryError error={error} onRetry={refetch} what="the announcements" />;

  return (
    <Box>
      {announcements.length !== 0 ? (
        <>
          <Stack spacing={2} pt={1} sx={{ minHeight: 400 }}>
            {_.take(announcements, 5).map((announcement) => (
              <Card
                key={announcement._id}
                sx={{
                  borderLeft: `2px solid ${announcement.bgColor}`,
                  // backgroundColor: announcement.bgColor,
                  borderRadius: 2,
                  cursor: "pointer",
                }}
                onClick={() => handleOpenModal(announcement)}
              >
                <CardContent>
                  <Typography variant="body1" fontWeight="bold">
                    {announcement.title}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {dayjs(announcement.createdAt).format("D MMMM, YYYY")}
                  </Typography>
                  <Typography variant="caption" display="block" mt={1}>
                    {announcement.description.substring(0, 50)}...
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </Stack>

          {/* View More Button */}
          <Box sx={{ textAlign: "center", mt: 3 }}>
            <Link
              to={"/announcements"}
              style={{ fontSize: "12px", color: "var(--primary-color)" }}
            >
              View More
            </Link>
          </Box>
        </>
      ) : (
        // <EmptyDataContainer />
        <Stack
          sx={{ minHeight: 250 }}
          justifyContent="center"
          alignItems="center"
        >
          <AnnouncementRounded color="secondary" />
          <Typography variant="body2">No Announcement </Typography>
        </Stack>
      )}

      {/* Announcement Details Modal */}
      <Modal open={Boolean(selectedAnnouncement)} onClose={handleCloseModal}>
        <Box
          sx={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            bgcolor: "background.paper",
            boxShadow: 24,
            p: 2,
            borderRadius: 2,
            width: { xs: "calc(100% - 32px)", sm: 400 },
            maxWidth: 560,
            maxHeight: "85vh",
            overflowY: "auto",
            overflowWrap: "anywhere",
          }}
        >
          {selectedAnnouncement && (
            <>
              <Typography variant="h6" fontWeight="bold">
                {selectedAnnouncement.title}
              </Typography>
              <Typography variant="caption" color="textSecondary">
                {dayjs(selectedAnnouncement.createdAt).format("D MMMM, YYYY")}
              </Typography>
              <Typography variant="body1" mt={2}>
                {selectedAnnouncement.description}
              </Typography>
              <Box sx={{ textAlign: "right", mt: 2 }}>
                <Button
                  variant="contained"
                  color="secondary"
                  onClick={handleCloseModal}
                >
                  Close
                </Button>
              </Box>
            </>
          )}
        </Box>
      </Modal>
    </Box>
  );
};

export default Announcement;
