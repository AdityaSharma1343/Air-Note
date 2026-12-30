import React, { useState, useEffect, useRef } from "react";
import { styled, keyframes } from "@mui/material/styles";
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  Drawer,
  List,
  ListItem,
  ListItemText,
  IconButton,
  TextField,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Avatar,
  Paper,
  Grid,
  Fade,
  Zoom,
  Grow,
  Badge,
  Chip,
  Skeleton,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import {
  Menu as MenuIcon,
  Send as SendIcon,
  AttachFile as AttachFileIcon,
  Person as PersonIcon,
  Warning as WarningIcon,
  Notifications as NotificationsIcon,
} from "@mui/icons-material";
import io from "socket.io-client";

// Config from env (dev) with same-origin fallback (production/LAN)
const SOCKET_SERVER_URL =
  process.env.REACT_APP_SOCKET_URL || window.location.origin;

// 🎨 Animations
const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
`;
const livePulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.5); }
  70% { box-shadow: 0 0 0 8px rgba(16, 185, 129, 0); }
  100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
`;
const alertGlow = keyframes`
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
`;

// 🧊 Glassmorphism Notice Card
const NoticeCard = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2.5),
  marginBottom: theme.spacing(2),
  borderRadius: "20px",
  background: "rgba(255, 255, 255, 0.03)",
  border: "1px solid rgba(255, 255, 255, 0.08)",
  transition: "all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1)",
  "&:hover": {
    transform: "translateY(-4px)",
    borderColor: "rgba(139, 92, 246, 0.4)",
    boxShadow: "0 12px 40px rgba(139, 92, 246, 0.15)",
  },
}));

// 💬 Modern Chat Bubble
const ChatBubble = styled(Box)(({ theme, isSelf }) => ({
  padding: theme.spacing(1.25, 2),
  borderRadius: isSelf ? "20px 20px 4px 20px" : "20px 20px 20px 4px",
  maxWidth: "80%",
  marginBottom: theme.spacing(1),
  background: isSelf
    ? "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)"
    : "rgba(255, 255, 255, 0.05)",
  color: isSelf ? "#ffffff" : theme.palette.text.primary,
  alignSelf: isSelf ? "flex-end" : "flex-start",
  animation: `${fadeIn} 0.3s ease-out`,
  boxShadow: isSelf ? "0 4px 15px rgba(139, 92, 246, 0.3)" : "none",
  border: isSelf ? "none" : "1px solid rgba(255, 255, 255, 0.08)",
}));

// 🚨 Cinematic Ragging Alert Button
const RaggingAlertButton = styled(Button)(() => ({
  background: "linear-gradient(90deg, #ef4444, #f97316, #ef4444)",
  backgroundSize: "200% 200%",
  animation: `${alertGlow} 3s ease infinite`,
  color: "#fff",
  fontWeight: "bold",
  fontSize: "1rem",
  border: "none",
  boxShadow: "0 4px 20px rgba(239, 68, 68, 0.4)",
  "&:hover": {
    background: "linear-gradient(90deg, #dc2626, #ea580c, #dc2626)",
    backgroundSize: "200% 200%",
    transform: "scale(1.02)",
    boxShadow: "0 6px 25px rgba(239, 68, 68, 0.6)",
  },
}));

// 🟢 Live Connection Dot
const StatusDot = styled("span")(({ isOnline }) => ({
  width: 8,
  height: 8,
  borderRadius: "50%",
  display: "inline-block",
  background: isOnline ? "#10b981" : "#ef4444",
  boxShadow: isOnline ? "0 0 10px #10b981" : "0 0 10px #ef4444",
  animation: isOnline ? `${livePulse} 2s infinite` : "none",
}));

const drawerWidth = 280;

const App = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [drawerOpen, setDrawerOpen] = useState(!isMobile);
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [users, setUsers] = useState([]);
  const [notices, setNotices] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [chatMessages, setChatMessages] = useState({});
  const [authDialogOpen, setAuthDialogOpen] = useState(true);
  const [userData, setUserData] = useState({ name: "", id: "" });
  const [newNotice, setNewNotice] = useState("");
  const [messageDraft, setMessageDraft] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [showWelcome, setShowWelcome] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [raggingAlerts, setRaggingAlerts] = useState([]);
  const [showAlertDialog, setShowAlertDialog] = useState(false);
  const [currentAlert, setCurrentAlert] = useState(null);
  const [unreadMessages, setUnreadMessages] = useState({});

  // Refs to prevent stale closures in Socket.IO listeners
  const userDataRef = useRef(userData);
  const selectedUserRef = useRef(selectedUser);
  const noticesEndRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    userDataRef.current = userData;
  }, [userData]);
  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);

  // Auto-scroll: notices
  useEffect(() => {
    noticesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [notices]);

  // Auto-scroll: chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [chatMessages, selectedUser]);

  // Socket Initialization (runs ONLY ONCE)
  useEffect(() => {
    const welcomeTimer = setTimeout(() => setShowWelcome(false), 3000);

    const socketInstance = io(SOCKET_SERVER_URL, {
      transports: ["websocket"],
      upgrade: false,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketInstance.on("connect", () => setIsConnected(true));
    socketInstance.on("connect_error", (error) => {
      setIsConnected(false);
      console.error("Connection error:", error.message);
    });
    socketInstance.on("disconnect", (reason) => {
      setIsConnected(false);
      if (reason === "io server disconnect") socketInstance.connect();
    });

    socketInstance.on("userList", (userList) => setUsers(userList));
    socketInstance.on("new_notice", (notice) =>
      setNotices((prev) => [...prev, notice]),
    );
    socketInstance.on("syncNotices", (serverNotices) =>
      setNotices(serverNotices),
    );

    socketInstance.on("new_message", (message) => {
      const chatKey =
        message.from.id === userDataRef.current.id
          ? message.to.id
          : message.from.id;
      setChatMessages((prev) => ({
        ...prev,
        [chatKey]: [...(prev[chatKey] || []), message],
      }));
      if (!selectedUserRef.current || selectedUserRef.current.id !== chatKey) {
        setUnreadMessages((prev) => ({
          ...prev,
          [chatKey]: (prev[chatKey] || 0) + 1,
        }));
      }
    });

    socketInstance.on("new_ragging_alert", (alert) => {
      setRaggingAlerts((prev) => [...prev, alert]);
      setCurrentAlert(alert);
      setShowAlertDialog(true);
    });

    setSocket(socketInstance);

    return () => {
      clearTimeout(welcomeTimer);
      socketInstance.disconnect();
    };
  }, []);

  // Authenticate once socket is ready
  useEffect(() => {
    if (socket && socket.connected && userData.name && userData.id) {
      socket.emit("authenticate", userData);
    }
  }, [socket, userData]);

  const handleAuth = () => {
    if (userData.name.trim() && userData.id.trim()) {
      setAuthDialogOpen(false);
    }
  };

  const handleSendNotice = () => {
    if (!newNotice.trim() && !selectedFile) return;
    const notice = {
      content: newNotice.trim(),
      from: userData,
      timestamp: new Date(),
    };

    if (selectedFile) {
      const reader = new FileReader();
      reader.onload = (readerEvent) => {
        notice.file = {
          data: readerEvent.target.result,
          name: selectedFile.name,
          type: selectedFile.type,
        };
        socket.emit("send_notice", notice);
        setNewNotice("");
        setSelectedFile(null);
      };
      reader.readAsDataURL(selectedFile);
    } else {
      socket.emit("send_notice", notice);
      setNewNotice("");
    }
  };

  const handleSendPrivateMessage = () => {
    const trimmedMessage = messageDraft.trim();
    if (!trimmedMessage || !selectedUser || !socket) return;
    socket.emit("private_message", {
      recipientId: selectedUser.id,
      message: trimmedMessage,
    });
    setMessageDraft("");
  };

  const handleFileSelect = (event) => {
    const selectedAttachment = event.target.files[0];
    if (!selectedAttachment) return;
    if (selectedAttachment.size > 10 * 1024 * 1024) {
      alert("File size should be less than 10MB");
      return;
    }
    setSelectedFile(selectedAttachment);
    event.target.value = ""; // allows re-selecting the same file later
  };

  const handlePreview = () => {
    if (!newNotice.trim() && !selectedFile) return;
    if (selectedFile) {
      const reader = new FileReader();
      reader.onload = (readerEvent) => {
        setPreviewData({
          content: newNotice.trim(),
          file: {
            data: readerEvent.target.result,
            name: selectedFile.name,
            type: selectedFile.type,
          },
          timestamp: new Date(),
          from: userData,
        });
        setPreviewOpen(true);
      };
      reader.readAsDataURL(selectedFile);
    } else {
      setPreviewData({
        content: newNotice.trim(),
        timestamp: new Date(),
        from: userData,
      });
      setPreviewOpen(true);
    }
  };

  const handleRaggingAlert = () => {
    if (!socket) return;
    socket.emit("ragging_alert", {
      message: "URGENT: Ragging Alert! Please help immediately!",
    });
  };

  const renderFilePreview = (attachment) => {
    if (!attachment || !attachment.data) return null;
    if (attachment.type.startsWith("image/")) {
      return (
        <img
          src={attachment.data}
          alt="Notice attachment"
          style={{
            maxWidth: "100%",
            borderRadius: "12px",
            boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
          }}
        />
      );
    }
    if (attachment.type === "application/pdf") {
      return (
        <embed
          src={attachment.data}
          type="application/pdf"
          width="100%"
          height="500px"
          style={{ borderRadius: "12px" }}
        />
      );
    }
    if (attachment.type.startsWith("video/")) {
      return (
        <video controls style={{ maxWidth: "100%", borderRadius: "12px" }}>
          <source src={attachment.data} type={attachment.type} />
        </video>
      );
    }
    return null;
  };

  const handleDrawerToggle = () => setDrawerOpen(!drawerOpen);

  const handleUserSelect = (user) => {
    setSelectedUser(user);
    setMessageDraft("");
    setUnreadMessages((prev) => ({ ...prev, [user.id]: 0 }));
    if (isMobile) setDrawerOpen(false);
  };

  const activeChatMessages = selectedUser
    ? chatMessages[selectedUser.id] || []
    : [];

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: "background.default",
      }}
    >
      {/* Welcome Splash */}
      {showWelcome && (
        <Fade in={showWelcome} timeout={500}>
          <Box
            sx={{
              position: "fixed",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "linear-gradient(135deg, #09090b 0%, #18181b 100%)",
              zIndex: 9999,
            }}
          >
            <Zoom in={showWelcome} timeout={500}>
              <Typography
                variant={isMobile ? "h4" : "h2"}
                sx={{
                  background:
                    "linear-gradient(135deg, #8b5cf6 0%, #06b6d4 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  fontWeight: 800,
                  textAlign: "center",
                  px: 2,
                }}
              >
                Welcome to Airnote
              </Typography>
            </Zoom>
          </Box>
        </Fade>
      )}

      {/* Ragging Alerts Banner */}
      {raggingAlerts.length > 0 && (
        <Box
          sx={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            zIndex: 1000,
            p: 2,
          }}
        >
          {raggingAlerts.map((alert, alertIndex) => (
            <Fade in={true} timeout={500} key={alertIndex}>
              <Paper
                sx={{
                  p: 2,
                  mb: 1,
                  background:
                    "linear-gradient(90deg, rgba(239,68,68,0.9), rgba(249,115,22,0.9))",
                  backdropFilter: "blur(10px)",
                  color: "white",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderRadius: "16px",
                  border: "1px solid rgba(255,255,255,0.2)",
                }}
              >
                <Box>
                  <Typography variant="h6" fontWeight="bold">
                    URGENT: Ragging Alert!
                  </Typography>
                  <Typography>
                    From: {alert.from.name} (ID: {alert.from.id})
                  </Typography>
                  <Typography variant="caption">
                    {new Date(alert.timestamp).toLocaleString()}
                  </Typography>
                </Box>
                <IconButton
                  color="inherit"
                  onClick={() =>
                    setRaggingAlerts((prev) =>
                      prev.filter(
                        (_, filterIndex) => filterIndex !== alertIndex,
                      ),
                    )
                  }
                >
                  <WarningIcon />
                </IconButton>
              </Paper>
            </Fade>
          ))}
        </Box>
      )}

      {/* Glass AppBar */}
      <AppBar
        position="fixed"
        sx={{ zIndex: (muiTheme) => muiTheme.zIndex.drawer + 2 }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            onClick={handleDrawerToggle}
            edge="start"
            sx={{ mr: 2, display: { sm: "none" } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography
            variant="h6"
            noWrap
            component="div"
            sx={{ flexGrow: 1, fontWeight: 700, letterSpacing: "0.5px" }}
          >
            Airnote
          </Typography>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              px: 1.5,
              py: 0.75,
              borderRadius: "999px",
              border: "1px solid rgba(255,255,255,0.08)",
              bgcolor: "rgba(255,255,255,0.03)",
            }}
          >
            <StatusDot isOnline={isConnected} />
            <Typography
              variant="caption"
              sx={{ color: "text.secondary", fontWeight: 600 }}
            >
              {isConnected ? "Live" : "Offline"}
            </Typography>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Glass Drawer */}
      <Drawer
        variant={isMobile ? "temporary" : "persistent"}
        open={drawerOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          width: isMobile ? "100%" : drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: isMobile ? "100%" : drawerWidth,
            boxSizing: "border-box",
            borderRight: "none",
          },
        }}
        anchor="left"
      >
        <Toolbar />
        <Box
          sx={{
            overflow: "auto",
            p: 2,
            height: "100%",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 700, color: "text.secondary" }}
            >
              Connected Users
            </Typography>
            {isMobile && (
              <IconButton onClick={handleDrawerToggle}>
                <MenuIcon />
              </IconButton>
            )}
          </Box>
          <List sx={{ flex: 1, overflow: "auto" }}>
            {users
              .filter((connectedUser) => connectedUser.id !== userData.id)
              .map((user) => (
                <Grow in={true} timeout={350} key={user.id}>
                  <ListItem
                    button
                    onClick={() => handleUserSelect(user)}
                    sx={{
                      mb: 1,
                      borderRadius: "12px",
                      transition: "all 0.2s ease",
                      "&:hover": { bgcolor: "rgba(255,255,255,0.05)" },
                      bgcolor:
                        selectedUser?.id === user.id
                          ? "rgba(139, 92, 246, 0.1)"
                          : "transparent",
                      border:
                        selectedUser?.id === user.id
                          ? "1px solid rgba(139, 92, 246, 0.3)"
                          : "1px solid transparent",
                    }}
                  >
                    <Badge
                      badgeContent={unreadMessages[user.id] || 0}
                      color="secondary"
                      sx={{ mr: 2 }}
                    >
                      <Avatar
                        sx={{
                          background:
                            "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                        }}
                      >
                        <PersonIcon />
                      </Avatar>
                    </Badge>
                    <ListItemText
                      primary={user.name}
                      secondary={`ID: ${user.id}`}
                    />
                  </ListItem>
                </Grow>
              ))}
          </List>
        </Box>
      </Drawer>

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
          mt: "64px",
          position: "relative",
          zIndex: 1,
        }}
      >
        <Grid container spacing={2}>
          {/* Notice Board */}
          <Grid item xs={12} md={8}>
            <Paper
              sx={{
                p: 2.5,
                height: isMobile ? "50vh" : "70vh",
                overflow: "auto",
                borderRadius: "20px",
                background: "rgba(255, 255, 255, 0.03)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.3)",
              }}
            >
              {/* Skeleton loaders while connecting */}
              {!isConnected &&
                notices.length === 0 &&
                [0, 1, 2].map((skeletonIndex) => (
                  <NoticeCard key={`skeleton-${skeletonIndex}`}>
                    <Box
                      sx={{ display: "flex", alignItems: "center", mb: 1.5 }}
                    >
                      <Skeleton variant="circular" width={32} height={32} />
                      <Skeleton width={120} sx={{ ml: 1.5 }} />
                      <Skeleton width={60} sx={{ ml: "auto" }} />
                    </Box>
                    <Skeleton width="100%" />
                    <Skeleton width="60%" />
                  </NoticeCard>
                ))}

              {/* Empty state */}
              {isConnected && notices.length === 0 && (
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    height: "100%",
                    opacity: 0.5,
                  }}
                >
                  <NotificationsIcon sx={{ fontSize: 60, mb: 2 }} />
                  <Typography variant="h6">No notices yet</Typography>
                  <Typography variant="body2">
                    Be the first to drop an update!
                  </Typography>
                </Box>
              )}

              {notices.map((notice, noticeIndex) => (
                <Grow in={true} timeout={350} key={noticeIndex}>
                  <NoticeCard>
                    <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                      <Avatar
                        sx={{
                          mr: 1,
                          background:
                            "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                          width: isMobile ? 24 : 32,
                          height: isMobile ? 24 : 32,
                        }}
                      >
                        <PersonIcon fontSize={isMobile ? "small" : "medium"} />
                      </Avatar>
                      <Typography
                        variant={isMobile ? "body2" : "subtitle2"}
                        sx={{ fontWeight: 700 }}
                      >
                        {notice.from.name}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{ ml: "auto", color: "text.secondary" }}
                      >
                        {new Date(notice.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </Typography>
                    </Box>
                    <Typography
                      variant={isMobile ? "body2" : "body1"}
                      sx={{ mb: 1 }}
                    >
                      {notice.content}
                    </Typography>
                    {notice.file && renderFilePreview(notice.file)}
                  </NoticeCard>
                </Grow>
              ))}
              <div ref={noticesEndRef} />
            </Paper>

            {/* Notice Composer */}
            <Box
              sx={{
                mt: 2,
                p: 2,
                borderRadius: "20px",
                background: "rgba(255, 255, 255, 0.03)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
              }}
            >
              {selectedFile && (
                <Chip
                  label={`📎 ${selectedFile.name}`}
                  onDelete={() => setSelectedFile(null)}
                  color="secondary"
                  variant="outlined"
                  sx={{ mb: 1.5, maxWidth: "100%" }}
                />
              )}
              <Box
                sx={{
                  display: "flex",
                  gap: 1,
                  flexDirection: isMobile ? "column" : "row",
                }}
              >
                <TextField
                  fullWidth
                  variant="outlined"
                  placeholder="Type your notice..."
                  value={newNotice}
                  onChange={(event) => setNewNotice(event.target.value)}
                />
                <Box
                  sx={{
                    display: "flex",
                    gap: 1,
                    justifyContent: isMobile ? "space-between" : "flex-end",
                    width: isMobile ? "100%" : "auto",
                  }}
                >
                  <input
                    accept="image/*,application/pdf,video/*"
                    style={{ display: "none" }}
                    id="file-input"
                    type="file"
                    onChange={handleFileSelect}
                  />
                  <label htmlFor="file-input">
                    <IconButton
                      component="span"
                      sx={{
                        bgcolor: "rgba(255,255,255,0.05)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        "&:hover": { bgcolor: "rgba(255,255,255,0.1)" },
                      }}
                    >
                      <AttachFileIcon />
                    </IconButton>
                  </label>
                  <Button
                    variant="outlined"
                    color="primary"
                    onClick={handlePreview}
                    disabled={!newNotice.trim() && !selectedFile}
                  >
                    Preview
                  </Button>
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={handleSendNotice}
                    disabled={!newNotice.trim() && !selectedFile}
                  >
                    <SendIcon />
                  </Button>
                </Box>
              </Box>
            </Box>
          </Grid>

          {/* Chat & Alerts Panel */}
          <Grid item xs={12} md={4}>
            <Paper
              sx={{
                p: 2.5,
                height: isMobile ? "40vh" : "70vh",
                overflow: "hidden",
                borderRadius: "20px",
                background: "rgba(255, 255, 255, 0.03)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.3)",
              }}
            >
              {selectedUser ? (
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    height: "100%",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      pb: 1.5,
                      borderBottom: "1px solid rgba(255,255,255,0.08)",
                    }}
                  >
                    <Avatar
                      sx={{
                        mr: 2,
                        background:
                          "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                      }}
                    >
                      <PersonIcon />
                    </Avatar>
                    <Typography
                      variant={isMobile ? "subtitle1" : "h6"}
                      sx={{ fontWeight: 700 }}
                    >
                      {selectedUser.name}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      flex: 1,
                      overflow: "auto",
                      display: "flex",
                      flexDirection: "column",
                      py: 2,
                      pr: 1,
                    }}
                  >
                    {activeChatMessages.length === 0 && (
                      <Box
                        sx={{
                          margin: "auto",
                          textAlign: "center",
                          opacity: 0.5,
                        }}
                      >
                        <Typography variant="body2">
                          No messages yet — say hi 👋
                        </Typography>
                      </Box>
                    )}
                    {activeChatMessages.map((message, messageIndex) => (
                      <ChatBubble
                        key={messageIndex}
                        isSelf={message.from.id === userData.id}
                      >
                        <Typography variant={isMobile ? "body2" : "body1"}>
                          {message.message}
                        </Typography>
                        {message.timestamp && (
                          <Typography
                            variant="caption"
                            sx={{
                              display: "block",
                              textAlign: "right",
                              opacity: 0.7,
                              mt: 0.5,
                              fontSize: "0.65rem",
                            }}
                          >
                            {new Date(message.timestamp).toLocaleTimeString(
                              [],
                              { hour: "2-digit", minute: "2-digit" },
                            )}
                          </Typography>
                        )}
                      </ChatBubble>
                    ))}
                    <div ref={messagesEndRef} />
                  </Box>
                  <Box
                    sx={{
                      display: "flex",
                      gap: 1,
                      pt: 1.5,
                      borderTop: "1px solid rgba(255,255,255,0.08)",
                    }}
                  >
                    <TextField
                      fullWidth
                      size="small"
                      variant="outlined"
                      placeholder={`Message ${selectedUser.name}...`}
                      value={messageDraft}
                      onChange={(event) => setMessageDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          handleSendPrivateMessage();
                        }
                      }}
                    />
                    <IconButton
                      color="primary"
                      onClick={handleSendPrivateMessage}
                      disabled={!messageDraft.trim()}
                      sx={{
                        bgcolor: "rgba(139, 92, 246, 0.15)",
                        border: "1px solid rgba(139, 92, 246, 0.3)",
                        "&:hover": { bgcolor: "rgba(139, 92, 246, 0.25)" },
                        "&.Mui-disabled": { bgcolor: "rgba(255,255,255,0.03)" },
                      }}
                    >
                      <SendIcon />
                    </IconButton>
                  </Box>
                </Box>
              ) : (
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    height: "100%",
                    opacity: 0.5,
                  }}
                >
                  <PersonIcon sx={{ fontSize: 60, mb: 2 }} />
                  <Typography variant="h6">Select a user</Typography>
                  <Typography variant="body2">
                    to start a private chat
                  </Typography>
                </Box>
              )}
            </Paper>

            <RaggingAlertButton
              variant="contained"
              fullWidth
              sx={{ mt: 2, py: isMobile ? 1.5 : 2 }}
              onClick={handleRaggingAlert}
            >
              <WarningIcon sx={{ mr: 1 }} /> Ragging Alert
            </RaggingAlertButton>
          </Grid>
        </Grid>
      </Box>

      {/* Auth Dialog */}
      <Dialog
        open={authDialogOpen}
        PaperProps={{
          sx: {
            borderRadius: "20px",
            p: 2,
            background: "rgba(24, 24, 27, 0.8)",
            backdropFilter: "blur(16px)",
            border: "1px solid rgba(255,255,255,0.08)",
          },
        }}
      >
        <DialogTitle
          sx={{
            textAlign: "center",
            fontWeight: 700,
            background: "linear-gradient(135deg, #8b5cf6 0%, #06b6d4 100%)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Welcome to Airnote
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Your Name"
            fullWidth
            value={userData.name}
            onChange={(event) =>
              setUserData({ ...userData, name: event.target.value })
            }
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Student ID"
            fullWidth
            value={userData.id}
            onChange={(event) =>
              setUserData({ ...userData, id: event.target.value })
            }
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={handleAuth}
            variant="contained"
            color="primary"
            fullWidth
          >
            Connect
          </Button>
        </DialogActions>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: "20px",
            background: "rgba(24, 24, 27, 0.9)",
            backdropFilter: "blur(16px)",
            border: "1px solid rgba(255,255,255,0.08)",
          },
        }}
      >
        <DialogTitle>Preview Your Post</DialogTitle>
        <DialogContent>
          {previewData && (
            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <Avatar
                  sx={{
                    mr: 1,
                    background:
                      "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                  }}
                >
                  <PersonIcon />
                </Avatar>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                  {previewData.from.name}
                </Typography>
              </Box>
              {previewData.content && (
                <Typography sx={{ mb: 2 }}>{previewData.content}</Typography>
              )}
              {previewData.file && renderFilePreview(previewData.file)}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPreviewOpen(false)}>Cancel</Button>
          <Button
            onClick={() => {
              handleSendNotice();
              setPreviewOpen(false);
            }}
            variant="contained"
            color="primary"
          >
            Send
          </Button>
        </DialogActions>
      </Dialog>

      {/* Ragging Alert Dialog */}
      <Dialog
        open={showAlertDialog}
        onClose={() => setShowAlertDialog(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: "20px",
            background: "rgba(24, 24, 27, 0.9)",
            backdropFilter: "blur(16px)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
          },
        }}
      >
        <DialogTitle
          sx={{
            background: "linear-gradient(90deg, #ef4444, #f97316)",
            color: "white",
            borderRadius: "20px 20px 0 0",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center" }}>
            <WarningIcon sx={{ mr: 1 }} /> URGENT: Ragging Alert!
          </Box>
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {currentAlert && (
            <Box>
              <Typography variant="h6" gutterBottom>
                From: {currentAlert.from.name} (ID: {currentAlert.from.id})
              </Typography>
              <Typography variant="body1" gutterBottom>
                {currentAlert.message}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {new Date(currentAlert.timestamp).toLocaleString()}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setShowAlertDialog(false)}
            variant="contained"
            sx={{
              background: "linear-gradient(90deg, #ef4444, #f97316)",
              color: "white",
              "&:hover": {
                background: "linear-gradient(90deg, #dc2626, #ea580c)",
              },
            }}
          >
            Acknowledge
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default App;
