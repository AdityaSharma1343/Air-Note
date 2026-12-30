import React, { useState, useEffect, useRef, useCallback } from "react";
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
  Snackbar,
  Alert,
  Tooltip,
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
  VolumeUp as VolumeUpIcon,
  VolumeOff as VolumeOffIcon,
  CheckCircleOutline as CheckCircleOutlineIcon,
  Close as CloseIcon,
} from "@mui/icons-material";
import io from "socket.io-client";

const SOCKET_SERVER_URL =
  process.env.REACT_APP_SOCKET_URL ||
  (window.location.port === "3000"
    ? `${window.location.protocol}//${window.location.hostname}:3001`
    : window.location.origin);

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
const edgePulse = keyframes`
  0%, 100% { box-shadow: inset 0 0 90px rgba(239, 68, 68, 0.22), inset 0 0 220px rgba(239, 68, 68, 0.10); }
  50% { box-shadow: inset 0 0 150px rgba(239, 68, 68, 0.45), inset 0 0 320px rgba(249, 115, 22, 0.22); }
`;
const alertShake = keyframes`
  0% { transform: translateX(0) scale(0.96); opacity: 0; }
  20% { transform: translateX(-8px) scale(1); opacity: 1; }
  40% { transform: translateX(7px); }
  60% { transform: translateX(-5px); }
  80% { transform: translateX(3px); }
  100% { transform: translateX(0); }
`;
const sirenRing = keyframes`
  0% { transform: scale(0.6); opacity: 0.9; }
  100% { transform: scale(1.9); opacity: 0; }
`;
const alertDotPulse = keyframes`
  0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.6); }
  70% { box-shadow: 0 0 0 9px rgba(239, 68, 68, 0); }
  100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
`;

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

const ChatBubble = styled(Box, {
  shouldForwardProp: (prop) => prop !== "isSelf",
})(({ theme, isSelf }) => ({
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

const StatusDot = styled("span", {
  shouldForwardProp: (prop) => prop !== "isOnline",
})(({ isOnline }) => ({
  width: 8,
  height: 8,
  borderRadius: "50%",
  display: "inline-block",
  flexShrink: 0,
  background: isOnline ? "#10b981" : "#ef4444",
  boxShadow: isOnline ? "0 0 10px #10b981" : "0 0 10px #ef4444",
  animation: isOnline ? `${livePulse} 2s infinite` : "none",
}));

const AlertOverlay = styled(Box)(() => ({
  position: "fixed",
  inset: 0,
  zIndex: 2000,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16,
  overflow: "auto",
  background: "rgba(9, 9, 11, 0.78)",
  backdropFilter: "blur(18px) saturate(1.1)",
  WebkitBackdropFilter: "blur(18px) saturate(1.1)",
}));

const EdgeGlow = styled(Box, {
  shouldForwardProp: (prop) => prop !== "disableMotion",
})(({ disableMotion }) => ({
  position: "absolute",
  inset: 0,
  pointerEvents: "none",
  animation: disableMotion ? "none" : `${edgePulse} 1.6s ease-in-out infinite`,
  boxShadow: "inset 0 0 120px rgba(239, 68, 68, 0.3)",
}));

const AlertCard = styled(Paper, {
  shouldForwardProp: (prop) => prop !== "disableMotion",
})(({ theme, disableMotion }) => ({
  position: "relative",
  width: "min(560px, 100%)",
  margin: "auto",
  padding: theme.spacing(4),
  borderRadius: "24px",
  textAlign: "center",
  background:
    "linear-gradient(165deg, rgba(46, 12, 16, 0.92) 0%, rgba(24, 24, 27, 0.96) 60%)",
  border: "1px solid rgba(239, 68, 68, 0.45)",
  boxShadow:
    "0 0 90px rgba(239, 68, 68, 0.28), 0 30px 90px rgba(0, 0, 0, 0.65)",
  animation: disableMotion
    ? "none"
    : `${alertShake} 0.55s cubic-bezier(0.36, 0.07, 0.19, 0.97)`,
  [theme.breakpoints.down("sm")]: { padding: theme.spacing(2.5) },
}));

const SirenHaloRing = styled("span", {
  shouldForwardProp: (prop) => prop !== "ringDelay" && prop !== "disableMotion",
})(({ ringDelay, disableMotion }) => ({
  position: "absolute",
  inset: 0,
  borderRadius: "50%",
  border: "2px solid rgba(239, 68, 68, 0.6)",
  animation: disableMotion ? "none" : `${sirenRing} 1.8s ease-out infinite`,
  animationDelay: ringDelay,
}));

const TimerChip = styled(Box)(({ theme }) => ({
  display: "inline-flex",
  alignItems: "center",
  gap: theme.spacing(1),
  padding: theme.spacing(0.75, 2),
  borderRadius: "999px",
  border: "1px solid rgba(239, 68, 68, 0.4)",
  background: "rgba(239, 68, 68, 0.08)",
  margin: theme.spacing(2, 0),
}));

const TimerDot = styled("span", {
  shouldForwardProp: (prop) => prop !== "disableMotion",
})(({ disableMotion }) => ({
  width: 8,
  height: 8,
  borderRadius: "50%",
  background: "#ef4444",
  animation: disableMotion ? "none" : `${alertDotPulse} 1.2s infinite`,
}));

const AcknowledgeButton = styled(Button)(() => ({
  background: "linear-gradient(90deg, #ef4444, #f97316)",
  color: "#fff",
  fontWeight: 700,
  fontSize: "1.05rem",
  padding: "14px 24px",
  boxShadow: "0 6px 25px rgba(239, 68, 68, 0.45)",
  "&:hover": {
    background: "linear-gradient(90deg, #dc2626, #ea580c)",
    boxShadow: "0 8px 30px rgba(239, 68, 68, 0.6)",
    transform: "scale(1.01)",
  },
}));

const drawerWidth = 280;

const App = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const prefersReducedMotion = useMediaQuery(
    "(prefers-reduced-motion: reduce)",
  );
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
  const [soundEnabled, setSoundEnabled] = useState(
    () => localStorage.getItem("airnote:sound") !== "false",
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [alertStartedAt, setAlertStartedAt] = useState(null);
  const [confirmAlertOpen, setConfirmAlertOpen] = useState(false);
  const [broadcastToastOpen, setBroadcastToastOpen] = useState(false);

  const userDataRef = useRef(userData);
  const selectedUserRef = useRef(selectedUser);
  const soundEnabledRef = useRef(soundEnabled);
  const noticesEndRef = useRef(null);
  const messagesEndRef = useRef(null);
  const audioContextRef = useRef(null);
  const sirenNodesRef = useRef(null);

  useEffect(() => {
    userDataRef.current = userData;
  }, [userData]);
  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const ensureAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audioContextRef.current = new AudioContextClass();
    }
    if (audioContextRef.current.state === "suspended") {
      audioContextRef.current.resume();
    }
    return audioContextRef.current;
  }, []);

  const startSiren = useCallback(() => {
    const audioContext = ensureAudioContext();
    if (!audioContext || sirenNodesRef.current) return;
    const carrierOscillator = audioContext.createOscillator();
    carrierOscillator.type = "sawtooth";
    carrierOscillator.frequency.value = 700;
    const sweepOscillator = audioContext.createOscillator();
    sweepOscillator.type = "sine";
    sweepOscillator.frequency.value = 1.6;
    const sweepDepth = audioContext.createGain();
    sweepDepth.gain.value = 320;
    sweepOscillator.connect(sweepDepth);
    sweepDepth.connect(carrierOscillator.frequency);
    const lowpassFilter = audioContext.createBiquadFilter();
    lowpassFilter.type = "lowpass";
    lowpassFilter.frequency.value = 1800;
    const masterGain = audioContext.createGain();
    masterGain.gain.setValueAtTime(0, audioContext.currentTime);
    masterGain.gain.linearRampToValueAtTime(
      0.07,
      audioContext.currentTime + 0.4,
    );
    carrierOscillator.connect(lowpassFilter);
    lowpassFilter.connect(masterGain);
    masterGain.connect(audioContext.destination);
    carrierOscillator.start();
    sweepOscillator.start();
    sirenNodesRef.current = { carrierOscillator, sweepOscillator, masterGain };
  }, [ensureAudioContext]);

  const stopSiren = useCallback(() => {
    const sirenNodes = sirenNodesRef.current;
    const audioContext = audioContextRef.current;
    sirenNodesRef.current = null;
    if (!sirenNodes || !audioContext) return;
    const stopAt = audioContext.currentTime + 0.25;
    sirenNodes.masterGain.gain.cancelScheduledValues(audioContext.currentTime);
    sirenNodes.masterGain.gain.setValueAtTime(
      sirenNodes.masterGain.gain.value,
      audioContext.currentTime,
    );
    sirenNodes.masterGain.gain.linearRampToValueAtTime(0, stopAt);
    sirenNodes.carrierOscillator.stop(stopAt + 0.05);
    sirenNodes.sweepOscillator.stop(stopAt + 0.05);
  }, []);

  const playNotificationBlip = useCallback(() => {
    if (!soundEnabledRef.current) return;
    const audioContext = ensureAudioContext();
    if (!audioContext || audioContext.state !== "running") return;
    const blipOscillator = audioContext.createOscillator();
    const blipGain = audioContext.createGain();
    blipOscillator.type = "sine";
    blipOscillator.frequency.setValueAtTime(880, audioContext.currentTime);
    blipOscillator.frequency.exponentialRampToValueAtTime(
      1318,
      audioContext.currentTime + 0.09,
    );
    blipGain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    blipGain.gain.exponentialRampToValueAtTime(
      0.06,
      audioContext.currentTime + 0.02,
    );
    blipGain.gain.exponentialRampToValueAtTime(
      0.0001,
      audioContext.currentTime + 0.22,
    );
    blipOscillator.connect(blipGain);
    blipGain.connect(audioContext.destination);
    blipOscillator.start();
    blipOscillator.stop(audioContext.currentTime + 0.25);
  }, [ensureAudioContext]);

  useEffect(() => {
    const resumeAudioOnGesture = () => {
      if (
        audioContextRef.current &&
        audioContextRef.current.state === "suspended"
      ) {
        audioContextRef.current.resume();
      }
    };
    window.addEventListener("pointerdown", resumeAudioOnGesture);
    return () =>
      window.removeEventListener("pointerdown", resumeAudioOnGesture);
  }, []);

  useEffect(() => {
    noticesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [notices]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
    });
  }, [chatMessages, selectedUser]);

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
    socketInstance.on("connect_error", (connectionError) => {
      setIsConnected(false);
      console.error("Connection error:", connectionError.message);
    });
    socketInstance.on("disconnect", (reason) => {
      setIsConnected(false);
      if (reason === "io server disconnect") socketInstance.connect();
    });

    socketInstance.on("userList", (userList) => setUsers(userList));
    socketInstance.on("new_notice", (notice) => {
      setNotices((prev) => [...prev, notice]);
      if (notice.from && notice.from.id !== userDataRef.current.id)
        playNotificationBlip();
    });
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
      if (message.from.id !== userDataRef.current.id) playNotificationBlip();
    });

    socketInstance.on("new_ragging_alert", (alertPayload) => {
      if (
        alertPayload.from &&
        alertPayload.from.id === userDataRef.current.id
      ) {
        setBroadcastToastOpen(true);
        return;
      }
      setRaggingAlerts((prev) => [...prev, alertPayload]);
      setCurrentAlert(alertPayload);
      setAlertStartedAt(Date.now());
      setShowAlertDialog(true);
    });

    setSocket(socketInstance);

    return () => {
      clearTimeout(welcomeTimer);
      socketInstance.disconnect();
    };
  }, [playNotificationBlip]);

  useEffect(() => {
    if (socket && socket.connected && userData.name && userData.id) {
      socket.emit("authenticate", userData);
    }
  }, [socket, userData]);

  useEffect(() => {
    if (showAlertDialog && soundEnabled) {
      startSiren();
    } else {
      stopSiren();
    }
    return () => stopSiren();
  }, [showAlertDialog, soundEnabled, startSiren, stopSiren]);

  useEffect(() => {
    if (!showAlertDialog) return undefined;
    setElapsedSeconds(0);
    const timerIntervalId = setInterval(
      () => setElapsedSeconds((prev) => prev + 1),
      1000,
    );
    return () => clearInterval(timerIntervalId);
  }, [showAlertDialog, alertStartedAt]);

  useEffect(() => {
    if (!showAlertDialog || typeof navigator.vibrate !== "function")
      return undefined;
    navigator.vibrate([180, 90, 180, 90, 420]);
    const vibrationIntervalId = setInterval(
      () => navigator.vibrate([180, 90, 420]),
      3000,
    );
    return () => {
      clearInterval(vibrationIntervalId);
      navigator.vibrate(0);
    };
  }, [showAlertDialog, alertStartedAt]);

  useEffect(
    () => () => {
      stopSiren();
      if (audioContextRef.current) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    },
    [stopSiren],
  );

  const handleAcknowledgeAlert = useCallback(() => {
    const remainingAlerts = raggingAlerts.filter(
      (queuedAlert) => queuedAlert !== currentAlert,
    );
    setRaggingAlerts(remainingAlerts);
    if (remainingAlerts.length > 0) {
      setCurrentAlert(remainingAlerts[remainingAlerts.length - 1]);
      setAlertStartedAt(Date.now());
    } else {
      setShowAlertDialog(false);
      setCurrentAlert(null);
    }
  }, [raggingAlerts, currentAlert]);

  const handleDismissAllAlerts = useCallback(() => {
    setRaggingAlerts([]);
    setCurrentAlert(null);
    setShowAlertDialog(false);
  }, []);

  useEffect(() => {
    if (!showAlertDialog) return undefined;
    const handleEscapeKey = (keyEvent) => {
      if (keyEvent.key === "Escape") handleAcknowledgeAlert();
    };
    window.addEventListener("keydown", handleEscapeKey);
    return () => window.removeEventListener("keydown", handleEscapeKey);
  }, [showAlertDialog, handleAcknowledgeAlert]);

  const handleAuth = () => {
    if (userData.name.trim() && userData.id.trim()) {
      ensureAudioContext();
      setAuthDialogOpen(false);
    }
  };

  const handleToggleSound = () => {
    ensureAudioContext();
    setSoundEnabled((prev) => {
      const nextSoundState = !prev;
      localStorage.setItem("airnote:sound", String(nextSoundState));
      return nextSoundState;
    });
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
    event.target.value = "";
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

  const handleConfirmBroadcast = () => {
    if (!socket) return;
    socket.emit("ragging_alert", {
      message: "URGENT: Ragging Alert! Please help immediately!",
    });
    setConfirmAlertOpen(false);
    setBroadcastToastOpen(true);
  };

  const handleOpenLatestAlert = () => {
    if (raggingAlerts.length === 0) return;
    setCurrentAlert(raggingAlerts[raggingAlerts.length - 1]);
    setAlertStartedAt(Date.now());
    setShowAlertDialog(true);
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

  const formatElapsedTime = (totalSeconds) => {
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    return `${minutes}:${seconds}`;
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
              zIndex: 1500,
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

      <AppBar
        position="fixed"
        sx={{ zIndex: (muiTheme) => muiTheme.zIndex.drawer + 2 }}
      >
        <Toolbar sx={{ gap: { xs: 0.25, sm: 1 }, px: { xs: 1, sm: 3 } }}>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            onClick={handleDrawerToggle}
            edge="start"
            size={isMobile ? "small" : "medium"}
            sx={{ mr: { xs: 0.5, sm: 2 }, display: { sm: "none" } }}
          >
            <MenuIcon />
          </IconButton>
          <Typography
            variant={isMobile ? "subtitle1" : "h6"}
            noWrap
            component="div"
            sx={{
              flexGrow: 1,
              fontWeight: 700,
              letterSpacing: "0.5px",
              minWidth: 0,
            }}
          >
            Airnote
          </Typography>
          <Tooltip title={soundEnabled ? "Mute all sounds" : "Unmute sounds"}>
            <IconButton
              color="inherit"
              onClick={handleToggleSound}
              size={isMobile ? "small" : "medium"}
              aria-label={soundEnabled ? "Mute all sounds" : "Unmute sounds"}
            >
              {soundEnabled ? (
                <VolumeUpIcon fontSize={isMobile ? "small" : "medium"} />
              ) : (
                <VolumeOffIcon fontSize={isMobile ? "small" : "medium"} />
              )}
            </IconButton>
          </Tooltip>
          <Tooltip
            title={
              raggingAlerts.length > 0
                ? "View active emergency alerts"
                : "No active alerts"
            }
          >
            <span>
              <IconButton
                color="inherit"
                disabled={raggingAlerts.length === 0}
                onClick={handleOpenLatestAlert}
                size={isMobile ? "small" : "medium"}
                aria-label="View emergency alerts"
              >
                <Badge badgeContent={raggingAlerts.length} color="error">
                  <NotificationsIcon fontSize={isMobile ? "small" : "medium"} />
                </Badge>
              </IconButton>
            </span>
          </Tooltip>
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.75,
              px: { xs: 1, sm: 1.5 },
              py: 0.6,
              borderRadius: "999px",
              border: "1px solid rgba(255,255,255,0.08)",
              bgcolor: "rgba(255,255,255,0.03)",
              flexShrink: 0,
            }}
          >
            <StatusDot isOnline={isConnected} />
            <Typography
              variant="caption"
              sx={{
                color: "text.secondary",
                fontWeight: 600,
                display: { xs: "none", sm: "block" },
              }}
            >
              {isConnected ? "Live" : "Offline"}
            </Typography>
          </Box>
        </Toolbar>
      </AppBar>

      <Drawer
        variant={isMobile ? "temporary" : "persistent"}
        open={drawerOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          width: isMobile ? "min(85vw, 320px)" : drawerWidth,
          flexShrink: 0,
          "& .MuiDrawer-paper": {
            width: isMobile ? "min(85vw, 320px)" : drawerWidth,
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
              <IconButton
                onClick={handleDrawerToggle}
                aria-label="close drawer"
              >
                <CloseIcon />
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

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 1.5, sm: 3 },
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
          minWidth: 0,
          position: "relative",
          zIndex: 1,
        }}
      >
        <Toolbar />
        <Grid container spacing={2}>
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
                      noWrap
                      sx={{ fontWeight: 700, minWidth: 0 }}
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
              onClick={() => setConfirmAlertOpen(true)}
            >
              <WarningIcon sx={{ mr: 1 }} /> Ragging Alert
            </RaggingAlertButton>
          </Grid>
        </Grid>
      </Box>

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

      <Dialog
        open={confirmAlertOpen}
        onClose={() => setConfirmAlertOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: "20px",
            background: "rgba(24, 24, 27, 0.92)",
            backdropFilter: "blur(16px)",
            border: "1px solid rgba(239, 68, 68, 0.35)",
          },
        }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            color: "#fca5a5",
            fontWeight: 700,
          }}
        >
          <WarningIcon /> Broadcast Emergency Alert?
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            This sends an immediate, full-screen emergency alert with a siren to
            every connected student on the network. Use it only for a genuine
            ragging emergency.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2, pt: 0 }}>
          <Button onClick={() => setConfirmAlertOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button
            onClick={handleConfirmBroadcast}
            variant="contained"
            sx={{
              background: "linear-gradient(90deg, #ef4444, #f97316)",
              color: "#fff",
              fontWeight: 700,
              "&:hover": {
                background: "linear-gradient(90deg, #dc2626, #ea580c)",
              },
            }}
          >
            Broadcast Alert
          </Button>
        </DialogActions>
      </Dialog>

      {showAlertDialog && currentAlert && (
        <AlertOverlay
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="ragging-alert-title"
        >
          <EdgeGlow disableMotion={prefersReducedMotion} />
          <AlertCard
            disableMotion={prefersReducedMotion}
            key={`${currentAlert.from.id}-${currentAlert.timestamp}`}
          >
            <Box
              sx={{
                position: "relative",
                width: 96,
                height: 96,
                mx: "auto",
                mb: 3,
              }}
            >
              <SirenHaloRing
                ringDelay="0s"
                disableMotion={prefersReducedMotion}
              />
              <SirenHaloRing
                ringDelay="0.9s"
                disableMotion={prefersReducedMotion}
              />
              <Box
                sx={{
                  position: "absolute",
                  inset: 12,
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "linear-gradient(135deg, #ef4444, #f97316)",
                  boxShadow: "0 0 40px rgba(239, 68, 68, 0.6)",
                }}
              >
                <WarningIcon sx={{ fontSize: 40, color: "#fff" }} />
              </Box>
            </Box>

            <Typography
              sx={{
                letterSpacing: "0.35em",
                fontSize: "0.7rem",
                fontWeight: 700,
                color: "#f87171",
                mb: 1,
              }}
            >
              EMERGENCY BROADCAST
            </Typography>
            <Typography
              id="ragging-alert-title"
              variant={isMobile ? "h5" : "h4"}
              sx={{ fontWeight: 800, color: "#fee2e2" }}
            >
              Ragging Alert Reported
            </Typography>

            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
                p: 1.5,
                my: 2.5,
                borderRadius: "16px",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                textAlign: "left",
              }}
            >
              <Avatar
                sx={{
                  background: "linear-gradient(135deg, #ef4444, #f97316)",
                  width: 44,
                  height: 44,
                  flexShrink: 0,
                }}
              >
                <PersonIcon />
              </Avatar>
              <Box sx={{ minWidth: 0 }}>
                <Typography noWrap sx={{ fontWeight: 700 }}>
                  {currentAlert.from.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  ID: {currentAlert.from.id} ·{" "}
                  {new Date(currentAlert.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Typography>
              </Box>
              <Chip
                label="SENDER"
                size="small"
                sx={{
                  ml: "auto",
                  flexShrink: 0,
                  bgcolor: "rgba(239,68,68,0.15)",
                  color: "#fca5a5",
                  fontWeight: 700,
                  fontSize: "0.65rem",
                }}
              />
            </Box>

            <Typography variant="body1" color="text.secondary">
              {currentAlert.message}
            </Typography>

            <Box>
              <TimerChip>
                <TimerDot disableMotion={prefersReducedMotion} />
                <Typography
                  sx={{
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    color: "#fca5a5",
                    fontVariantNumeric: "tabular-nums",
                    fontSize: "0.85rem",
                  }}
                >
                  ACTIVE FOR {formatElapsedTime(elapsedSeconds)}
                </Typography>
              </TimerChip>
            </Box>

            {raggingAlerts.length > 1 && (
              <Typography
                variant="caption"
                display="block"
                color="text.secondary"
                sx={{ mb: 1 }}
              >
                {raggingAlerts.length - 1} more alert
                {raggingAlerts.length > 2 ? "s" : ""} pending after this one
              </Typography>
            )}

            <AcknowledgeButton
              autoFocus
              fullWidth
              onClick={handleAcknowledgeAlert}
              startIcon={<CheckCircleOutlineIcon />}
            >
              Acknowledge &amp; Silence
            </AcknowledgeButton>
            {raggingAlerts.length > 1 && (
              <Button
                fullWidth
                color="inherit"
                onClick={handleDismissAllAlerts}
                sx={{ mt: 1, color: "text.secondary" }}
              >
                Dismiss all {raggingAlerts.length} alerts
              </Button>
            )}
            <Typography
              variant="caption"
              display="block"
              color="text.secondary"
              sx={{ mt: 1.5 }}
            >
              Acknowledging silences the siren on this device. Esc also works.
            </Typography>
          </AlertCard>
        </AlertOverlay>
      )}

      <Snackbar
        open={broadcastToastOpen}
        autoHideDuration={4000}
        onClose={() => setBroadcastToastOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setBroadcastToastOpen(false)}
          severity="error"
          variant="filled"
          sx={{ borderRadius: "12px", fontWeight: 600 }}
        >
          Emergency alert broadcast to all connected students.
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default App;
