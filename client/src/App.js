import React, { useState, useEffect } from "react";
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
  Slide,
  Zoom,
  Grow,
  useTheme,
  useMediaQuery,
  CircularProgress,
} from "@mui/material";
import {
  Menu as MenuIcon,
  Send as SendIcon,
  AttachFile as AttachFileIcon,
  Person as PersonIcon,
  Warning as WarningIcon,
  Notifications as NotificationsIcon,
} from "@mui/icons-material";
import { openDB } from "idb";
import io from "socket.io-client";

// Animation keyframes
const fadeIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

const slideIn = keyframes`
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(0);
  }
`;

const pulse = keyframes`
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.05);
  }
  100% {
    transform: scale(1);
  }
`;

// Styled components
const AnimatedMain = styled("main", {
  shouldForwardProp: (prop) => prop !== "open",
})(({ theme, open }) => ({
  flexGrow: 1,
  padding: theme.spacing(3),
  transition: theme.transitions.create("margin", {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  marginLeft: `-${drawerWidth}px`,
  ...(open && {
    transition: theme.transitions.create("margin", {
      easing: theme.transitions.easing.easeOut,
      duration: theme.transitions.duration.enteringScreen,
    }),
    marginLeft: 0,
  }),
}));

const NoticeCard = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2),
  marginBottom: theme.spacing(2),
  borderRadius: "12px",
  boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
  transition: "transform 0.2s ease-in-out",
  "&:hover": {
    transform: "translateY(-5px)",
  },
}));

const ChatBubble = styled(Box)(({ theme, isSelf }) => ({
  padding: theme.spacing(1, 2),
  borderRadius: "20px",
  maxWidth: "70%",
  marginBottom: theme.spacing(1),
  backgroundColor: isSelf
    ? theme.palette.primary.main
    : theme.palette.grey[200],
  color: isSelf
    ? theme.palette.primary.contrastText
    : theme.palette.text.primary,
  alignSelf: isSelf ? "flex-end" : "flex-start",
  animation: `${fadeIn} 0.3s ease-out`,
}));

const RaggingAlertButton = styled(Button)(({ theme }) => ({
  animation: `${pulse} 2s infinite`,
  "&:hover": {
    animation: "none",
    transform: "scale(1.05)",
  },
}));

const drawerWidth = 240;

// Add new styled component for notification dot
const NotificationDot = styled("div")(({ theme }) => ({
  width: 8,
  height: 8,
  borderRadius: "50%",
  backgroundColor: theme.palette.success.main,
  position: "absolute",
  top: 8,
  right: 8,
}));

const App = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [drawerOpen, setDrawerOpen] = useState(!isMobile);
  const [socket, setSocket] = useState(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [users, setUsers] = useState([]);
  const [notices, setNotices] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [chatMessages, setChatMessages] = useState({});
  const [authDialogOpen, setAuthDialogOpen] = useState(true);
  const [userData, setUserData] = useState({ name: "", id: "" });
  const [newNotice, setNewNotice] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [showWelcome, setShowWelcome] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [raggingAlerts, setRaggingAlerts] = useState([]);
  const [showAlertDialog, setShowAlertDialog] = useState(false);
  const [currentAlert, setCurrentAlert] = useState(null);
  const [unreadMessages, setUnreadMessages] = useState({});

  useEffect(() => {
    // Hide welcome screen after 3 seconds
    const welcomeTimer = setTimeout(() => {
      setShowWelcome(false);
    }, 3000);

    const socket = io("http://localhost:3001", {
      transports: ["websocket"],
      upgrade: false,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    // Handle connection events
    socket.on("connect", () => {
      console.log("Connected to server");
      if (userData.name && userData.id) {
        socket.emit("authenticate", userData);
      }
    });

    socket.on("connect_error", (error) => {
      console.error("Connection error:", error);
      alert(
        "Failed to connect to server. Please check if the server is running and try again.",
      );
    });

    socket.on("disconnect", (reason) => {
      console.log("Disconnected from server:", reason);
      if (reason === "io server disconnect") {
        socket.connect();
      }
    });

    // Handle user list updates
    socket.on("userList", (userList) => {
      console.log("Received user list:", userList);
      setUsers(userList);
    });

    // Handle new notices
    socket.on("new_notice", (notice) => {
      console.log("Received new notice:", notice);
      setNotices((prev) => [...prev, notice]);
    });

    // Handle sync notices
    socket.on("syncNotices", (serverNotices) => {
      console.log("Syncing notices:", serverNotices);
      setNotices(serverNotices);
    });

    // Handle private messages
    socket.on("new_message", (message) => {
      console.log("Received private message:", message);

      // Determine the chat key based on who sent the message
      const chatKey =
        message.from.id === userData.id ? message.to.id : message.from.id;

      setChatMessages((prev) => ({
        ...prev,
        [chatKey]: [...(prev[chatKey] || []), message],
      }));

      // Update unread messages count if not in the current chat
      if (!selectedUser || selectedUser.id !== chatKey) {
        setUnreadMessages((prev) => ({
          ...prev,
          [chatKey]: (prev[chatKey] || 0) + 1,
        }));
      }
    });

    // Handle ragging alerts
    socket.on("new_ragging_alert", (alert) => {
      console.log("Received ragging alert:", alert);
      setRaggingAlerts((prev) => [...prev, alert]);
      setCurrentAlert(alert);
      setShowAlertDialog(true);
    });

    setSocket(socket);

    return () => {
      clearTimeout(welcomeTimer);
      if (socket) {
        socket.disconnect();
      }
    };
  }, [userData, selectedUser]);

  const handleSendNotice = () => {
    if (!newNotice.trim() && !selectedFile) return;

    const notice = {
      content: newNotice.trim(),
      from: userData,
      timestamp: new Date(),
    };

    if (selectedFile) {
      const reader = new FileReader();
      reader.onload = (e) => {
        notice.file = {
          data: e.target.result,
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

  const handlePrivateMessage = (e) => {
    if (e.key === "Enter" && e.target.value.trim()) {
      const message = e.target.value.trim();
      socket.emit("private_message", {
        recipientId: selectedUser.id,
        message,
      });
      e.target.value = "";
    }
  };

  const handleAuth = () => {
    if (userData.name && userData.id) {
      setAuthDialogOpen(false);
      if (socket) {
        socket.emit("authenticate", userData);
      }
    }
  };

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        alert("File size should be less than 10MB");
        return;
      }
      setSelectedFile(file);
    }
  };

  const handlePreview = () => {
    if (!newNotice.trim() && !selectedFile) {
      return;
    }

    if (selectedFile) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64File = e.target.result;
        const fileData = {
          data: base64File,
          name: selectedFile.name,
          type: selectedFile.type,
        };

        setPreviewData({
          content: newNotice.trim(),
          file: fileData,
          timestamp: new Date(),
          from: userData,
        });
        setPreviewOpen(true);
      };
      reader.onerror = (error) => {
        console.error("Error reading file:", error);
        alert("Error reading file. Please try again.");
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

  const renderFilePreview = (fileData) => {
    if (!fileData || !fileData.data) return null;

    if (fileData.type.startsWith("image/")) {
      return (
        <img
          src={fileData.data}
          alt="Notice"
          style={{
            maxWidth: "100%",
            borderRadius: "8px",
            boxShadow: "0 2px 8px rgba(0, 0, 0, 0.1)",
          }}
        />
      );
    }

    if (fileData.type === "application/pdf") {
      return (
        <embed
          src={fileData.data}
          type="application/pdf"
          width="100%"
          height="500px"
          style={{ borderRadius: "8px" }}
        />
      );
    }

    if (fileData.type.startsWith("video/")) {
      return (
        <video
          controls
          style={{
            maxWidth: "100%",
            borderRadius: "8px",
          }}
        >
          <source src={fileData.data} type={fileData.type} />
        </video>
      );
    }

    return null;
  };

  const handleDrawerToggle = () => {
    setDrawerOpen(!drawerOpen);
  };

  const handleUserSelect = (user) => {
    setSelectedUser(user);
    setUnreadMessages((prev) => ({
      ...prev,
      [user.id]: 0,
    }));
    if (isMobile) setDrawerOpen(false);
  };

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: "background.default",
      }}
    >
      {showWelcome && (
        <Fade in={showWelcome} timeout={500}>
          <Box
            sx={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: "primary.main",
              zIndex: 9999,
            }}
          >
            <Zoom in={showWelcome} timeout={500}>
              <Typography
                variant={isMobile ? "h4" : "h2"}
                sx={{
                  color: "white",
                  fontWeight: "bold",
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

      {/* Ragging Alerts Display */}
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
          {raggingAlerts.map((alert, index) => (
            <Fade in={true} timeout={500} key={index}>
              <Paper
                sx={{
                  p: 2,
                  mb: 1,
                  bgcolor: "error.main",
                  color: "white",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Box>
                  <Typography variant="h6">URGENT: Ragging Alert!</Typography>
                  <Typography>
                    From: {alert.from.name} (ID: {alert.from.id})
                  </Typography>
                  <Typography>
                    {new Date(alert.timestamp).toLocaleString()}
                  </Typography>
                </Box>
                <IconButton
                  color="inherit"
                  onClick={() => {
                    setRaggingAlerts((prev) =>
                      prev.filter((_, i) => i !== index),
                    );
                  }}
                >
                  <WarningIcon />
                </IconButton>
              </Paper>
            </Fade>
          ))}
        </Box>
      )}

      <AppBar
        position="fixed"
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 2,
          bgcolor: "primary.main",
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.1)",
        }}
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
            sx={{
              flexGrow: 1,
              fontWeight: "bold",
              letterSpacing: "1px",
              fontSize: isMobile ? "1rem" : "1.25rem",
            }}
          >
            Airnote
          </Typography>
          <IconButton color="inherit">
            <NotificationsIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Drawer
        variant={isMobile ? "temporary" : "persistent"}
        open={drawerOpen}
        onClose={handleDrawerToggle}
        ModalProps={{
          keepMounted: true,
        }}
        sx={{
          width: isMobile ? "100%" : drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: isMobile ? "100%" : drawerWidth,
            boxSizing: "border-box",
            bgcolor: "background.paper",
            borderRight: "none",
            boxShadow: "4px 0 20px rgba(0, 0, 0, 0.1)",
            position: "relative",
            zIndex: (theme) => theme.zIndex.drawer,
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
              sx={{ fontWeight: "bold", color: "text.secondary" }}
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
            {users.map((user, index) => (
              <Grow in={true} timeout={index * 100} key={user.id}>
                <ListItem
                  button
                  onClick={() => handleUserSelect(user)}
                  sx={{
                    mb: 1,
                    borderRadius: "12px",
                    position: "relative",
                    "&:hover": {
                      bgcolor: "action.hover",
                    },
                  }}
                >
                  <Avatar
                    sx={{
                      mr: 2,
                      bgcolor: "primary.main",
                      animation: `${pulse} 1s infinite`,
                    }}
                  >
                    <PersonIcon />
                  </Avatar>
                  <ListItemText
                    primary={user.name}
                    secondary={`ID: ${user.id}`}
                  />
                  {unreadMessages[user.id] > 0 && <NotificationDot />}
                </ListItem>
              </Grow>
            ))}
          </List>
        </Box>
      </Drawer>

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
          <Grid item xs={12} md={8}>
            <Paper
              sx={{
                p: 2,
                height: isMobile ? "50vh" : "70vh",
                overflow: "auto",
                borderRadius: "12px",
                bgcolor: "background.paper",
                boxShadow: "0 4px 20px rgba(0, 0, 0, 0.1)",
              }}
            >
              {notices.map((notice, index) => (
                <Grow in={true} timeout={index * 100} key={index}>
                  <NoticeCard>
                    <Box sx={{ display: "flex", alignItems: "center", mb: 1 }}>
                      <Avatar
                        sx={{
                          mr: 1,
                          bgcolor: "primary.main",
                          width: isMobile ? 24 : 32,
                          height: isMobile ? 24 : 32,
                        }}
                      >
                        <PersonIcon fontSize={isMobile ? "small" : "medium"} />
                      </Avatar>
                      <Typography
                        variant={isMobile ? "body2" : "subtitle2"}
                        sx={{ fontWeight: "bold" }}
                      >
                        {notice.from.name}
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
            </Paper>
            <Box
              sx={{
                mt: 2,
                display: "flex",
                gap: 1,
                bgcolor: "background.paper",
                p: 2,
                borderRadius: "12px",
                boxShadow: "0 4px 20px rgba(0, 0, 0, 0.1)",
                flexDirection: isMobile ? "column" : "row",
              }}
            >
              <TextField
                fullWidth
                variant="outlined"
                placeholder="Type your notice..."
                value={newNotice}
                onChange={(e) => setNewNotice(e.target.value)}
                error={!newNotice.trim() && !selectedFile}
                helperText={
                  !newNotice.trim() && !selectedFile
                    ? "Please enter a message or attach a file"
                    : ""
                }
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "12px",
                  },
                }}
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
                      bgcolor: "primary.main",
                      color: "white",
                      "&:hover": {
                        bgcolor: "primary.dark",
                      },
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
                  sx={{
                    borderRadius: "12px",
                    minWidth: "48px",
                  }}
                >
                  Preview
                </Button>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={handleSendNotice}
                  disabled={!newNotice.trim() && !selectedFile}
                  sx={{
                    borderRadius: "12px",
                    minWidth: "48px",
                  }}
                >
                  <SendIcon />
                </Button>
              </Box>
            </Box>
          </Grid>
          <Grid item xs={12} md={4}>
            <Paper
              sx={{
                p: 2,
                height: isMobile ? "40vh" : "70vh",
                overflow: "auto",
                borderRadius: "12px",
                bgcolor: "background.paper",
                boxShadow: "0 4px 20px rgba(0, 0, 0, 0.1)",
              }}
            >
              {selectedUser && (
                <Box>
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      mb: 2,
                      pb: 1,
                      borderBottom: "1px solid",
                      borderColor: "divider",
                    }}
                  >
                    <Avatar
                      sx={{
                        mr: 2,
                        bgcolor: "primary.main",
                        animation: `${pulse} 2s infinite`,
                      }}
                    >
                      <PersonIcon />
                    </Avatar>
                    <Typography
                      variant={isMobile ? "subtitle1" : "h6"}
                      sx={{ fontWeight: "bold" }}
                    >
                      Chat with {selectedUser.name}
                    </Typography>
                  </Box>
                  <Box
                    sx={{
                      height: isMobile ? "25vh" : "50vh",
                      overflow: "auto",
                      display: "flex",
                      flexDirection: "column",
                      gap: 1,
                    }}
                  >
                    {(chatMessages[selectedUser.id] || []).map((msg, index) => (
                      <ChatBubble
                        key={index}
                        isSelf={msg.from.id === userData.id}
                      >
                        <Typography variant={isMobile ? "body2" : "body1"}>
                          {msg.message}
                        </Typography>
                      </ChatBubble>
                    ))}
                  </Box>
                  <TextField
                    fullWidth
                    variant="outlined"
                    placeholder="Type a message..."
                    onKeyPress={handlePrivateMessage}
                    sx={{
                      mt: 2,
                      "& .MuiOutlinedInput-root": {
                        borderRadius: "12px",
                      },
                    }}
                  />
                </Box>
              )}
            </Paper>
            <RaggingAlertButton
              variant="contained"
              color="error"
              fullWidth
              sx={{
                mt: 2,
                borderRadius: "12px",
                py: isMobile ? 1.5 : 2,
              }}
              onClick={handleRaggingAlert}
            >
              <WarningIcon sx={{ mr: 1 }} />
              Ragging Alert
            </RaggingAlertButton>
          </Grid>
        </Grid>
      </Box>

      <Dialog
        open={authDialogOpen}
        PaperProps={{
          sx: {
            borderRadius: "12px",
            p: 2,
          },
        }}
      >
        <DialogTitle
          sx={{
            textAlign: "center",
            fontWeight: "bold",
            color: "primary.main",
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
            onChange={(e) => setUserData({ ...userData, name: e.target.value })}
            sx={{
              mb: 2,
              "& .MuiOutlinedInput-root": {
                borderRadius: "12px",
              },
            }}
          />
          <TextField
            margin="dense"
            label="Student ID"
            fullWidth
            value={userData.id}
            onChange={(e) => setUserData({ ...userData, id: e.target.value })}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: "12px",
              },
            }}
          />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button
            onClick={handleAuth}
            variant="contained"
            color="primary"
            fullWidth
            sx={{ borderRadius: "12px" }}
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
      >
        <DialogTitle>Preview Your Post</DialogTitle>
        <DialogContent>
          {previewData && (
            <Box sx={{ mt: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <Avatar sx={{ mr: 1, bgcolor: "primary.main" }}>
                  <PersonIcon />
                </Avatar>
                <Typography variant="subtitle1" sx={{ fontWeight: "bold" }}>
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
      >
        <DialogTitle sx={{ bgcolor: "error.main", color: "white" }}>
          <Box sx={{ display: "flex", alignItems: "center" }}>
            <WarningIcon sx={{ mr: 1 }} />
            URGENT: Ragging Alert!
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
            color="error"
          >
            Acknowledge
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default App;
