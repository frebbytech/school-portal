import { DeleteRounded, Label } from "@mui/icons-material";
import LocalLibraryRoundedIcon from "@mui/icons-material/LocalLibraryRounded";
import LocalLibraryOutlinedIcon from "@mui/icons-material/LocalLibraryOutlined";
import { Divider, IconButton, Stack, Typography, Tooltip } from "@mui/material";
import React from "react";
import { motion } from "framer-motion";
import { formatDate } from "@/lib/dates";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useDeleteNotification, useMarkAsRead } from "@/hooks/useNotifications";
import { clickable } from "@/lib/a11y";

function CustomNotificationItem({
  _id,
  type,
  title,
  album,
  active,
  description,
  link,
  createdAt,
  closeDrawer,
  index,
}) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const markAsRead = useMarkAsRead();
  const deleteNotification = useDeleteNotification();

  const handleMarkAsRead = () => {
    markAsRead.mutate(_id);
  };

  const handleRemove = () => {
    deleteNotification.mutate(_id);
  };

  const handleItemClick = () => {
    closeDrawer(false);
    if (type === "Event") {
      navigate(`${link}?redirect_to=${pathname}`, {
        state: {
          prevPath: pathname,
        },
      });
    }
    handleMarkAsRead();
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -80 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 80 }}
      transition={{ duration: 0.3, delay: index * 0.15 }}
      className="notification-item"
      style={{
        padding: "0 16px 0 16px",
        borderRadius: "12px",
        cursor: "pointer",
        backgroundColor: active ? "rgba(255, 192, 159, 0.1)" : "#fff",
      }}
    >
      <div {...clickable(handleItemClick)}>
        <Stack direction="row" justifyContent="space-between" py={1}>
          <Typography variant="body2" color='secondary' fontWeight="bold">
            {title}
          </Typography>
          {active && <Label htmlColor="green" />}
        </Stack>
        {album && (
          <img
            alt=""
            src={album}
            style={{ width: "100%", height: "120px", objectFit: "cover" }}
            onClick={handleItemClick}
          />
        )}

        <Typography
          variant="body2"
          sx={
            {
              // fontSize: 12,
              // textOverflow: `ellipsis`,
              // whiteSpace: "nowrap",
              // overflow: "hidden",
            }
          }
        >
          {description}
        </Typography>
        {["Event", "Announcement"].includes(type) && (
          <Link
            to={link}
            style={{
              display: "block",
              width: "100%",
              textAlign: "right",
              fontSize: "12px",
            }}
          >
            Read More
          </Link>
        )}
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr auto",
          alignItems: "center",
          paddingTop: "4px",
        }}
      >
        <Typography
          variant="caption"
          fontStyle="italic"
          color="primary"
          fontWeight="bold"
        >
          {formatDate(createdAt, "LLL")}
        </Typography>
        <Stack direction="row">
          {active ? (
            <Tooltip title="Mark as unread">
              <IconButton aria-label="Mark as unread" onClick={handleMarkAsRead}>
                <LocalLibraryRoundedIcon />
              </IconButton>
            </Tooltip>
          ) : (
            <Tooltip title="Mark as read">
              <IconButton aria-label="Mark as read">
                <LocalLibraryOutlinedIcon />
              </IconButton>
            </Tooltip>
          )}

          <Tooltip title="Remove">
            <IconButton aria-label="Delete" onClick={handleRemove}>
              <DeleteRounded />
            </IconButton>
          </Tooltip>
        </Stack>
      </div>
      <Divider />
    </motion.div>
  );
}

export default CustomNotificationItem;
