// src/MapViewPage.jsx

import { useEffect, useState, useMemo } from "react";
import { collection, onSnapshot, query } from "firebase/firestore";
import { signInAnonymously } from "firebase/auth";
import { auth, database } from "./firebase";
import { DEFAULT_COORDINATES } from "./constants";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
  Circle,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import {
  Box,
  Typography,
  Avatar,
  Paper,
  IconButton,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  CircularProgress,
} from "@mui/material";
import {
  LocationOn,
  Refresh,
  Shuffle,
  ChevronLeft,
  ChevronRight,
} from "@mui/icons-material";

// Map control component
function MapUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center);
  }, [center, map]);
  return null;
}

// Custom map markers
const createIcon = (color) =>
  new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-${color}.png`,
    iconRetinaUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl:
      "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
  });

// Define a purple taxi icon

const realLocationIcon = createIcon("blue");
const simulatedIcon = createIcon("green");
const taxiCon = createIcon("gold");
const busCon = createIcon("black");
const taxiIcon = new L.Icon({
  iconUrl: "./taxi.jpg", // replace with your taxi icon file
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
  className: "purple-taxi-icon",
});

const getShadeOfRed = (count) => {
  if (count < 3) return "#ffcccc"; // very light red
  if (count < 5) return "#ff9999";
  if (count < 10) return "#ff6666";
  if (count < 15) return "#ff3333";
  if (count < 20) return "#cc0000";
  return "#800000"; // darkest red
};
export default function MapViewPage() {
  const [users, setUsers] = useState({});
  const [loading, setLoading] = useState(true);
  const [ranks, setRanks] = useState({});
  const [panelOpen, setPanelOpen] = useState(true);
  const [buses, setBuses] = useState({});
  const [crimeAreas, setcrimeAreas] = useState({});
  const lat = -26.195384;
  const lon = 28.038678;
  // Calculate map center
  const center = useMemo(() => {
    const userList = Object.values(users);
    if (userList.length === 0)
      return [DEFAULT_COORDINATES.latitude, DEFAULT_COORDINATES.longitude];

    const latitudes = userList.map((user) => user.latitude);
    const longitudes = userList.map((user) => user.longitude);

    return [
      (Math.max(...latitudes) + Math.min(...latitudes)) / 2,
      (Math.max(...longitudes) + Math.min(...longitudes)) / 2,
    ];
  }, [users]);

  // Firestore listener
  useEffect(() => {
    const initialize = async () => {
      try {
        await signInAnonymously(auth);
        const q = query(collection(database, "address"));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
          const usersData = {};
          querySnapshot.forEach((doc) => {
            usersData[doc.id] = doc.data();
          });
          setUsers(usersData);
          setLoading(false);
        });

        return () => unsubscribe();
      } catch (error) {
        console.error("Authentication error:", error);
        setLoading(false);
      }
    };
    const getRank = async () => {
      try {
        await signInAnonymously(auth);
        const r = query(collection(database, "taxiRank"));
        const taxis = onSnapshot(r, (querySnapshot) => {
          const rankData = {};
          querySnapshot.forEach((doc) => {
            rankData[doc.id] = doc.data();
          });
          setRanks(rankData);
          setLoading(false);
        });
      } catch (error) {
        console.error("Authentication error:", error);
        setLoading(false);
      }
    };
    const getBus = async () => {
      try {
        await signInAnonymously(auth);
        const b = query(collection(database, "busRank"));
        const buses = onSnapshot(b, (querySnapshot) => {
          const rankData = {};
          querySnapshot.forEach((doc) => {
            rankData[doc.id] = doc.data();
          });
          setBuses(rankData);
          setLoading(false);
        });
      } catch (error) {
        console.error("Authentication error:", error);
        setLoading(false);
      }
    };
    const getCrime = async () => {
      try {
        await signInAnonymously(auth);
        const c = query(collection(database, "crime"));
        const crimes = onSnapshot(c, (querySnapshot) => {
          const crimeData = {};
          querySnapshot.forEach((doc) => {
            crimeData[doc.id] = doc.data();
          });
          setcrimeAreas(crimeData);
          setLoading(false);
        });
      } catch (error) {
        console.error("Authentication error:", error);
        setLoading(false);
      }
    };

    initialize();
    getRank();
    getBus();
    getCrime();
  }, []);

  const refreshData = () => setLoading(true);

  return (
    <Box sx={{ height: "100vh", width: "100%", position: "relative" }}>
      <MapContainer
        center={center}
        zoom={13}
        style={{ height: "100%", width: "100%" }}
      >
        <MapUpdater center={center} />
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        {Object.entries(users).map(([userId, user]) => (
          <Marker
            key={userId}
            position={[user.latitude, user.longitude]}
            icon={user.current ? simulatedIcon : realLocationIcon}
          >
            <Popup>
              <Box display="flex" alignItems="center" gap={1}>
                <Avatar
                  sx={{
                    bgcolor: user.current ? "#298422ff" : "#2196f3",
                    width: 32,
                    height: 32,
                    fontSize: "0.875rem",
                  }}
                >
                  {user.name?.charAt(0).toUpperCase() || "?"}
                </Avatar>
                <Box>
                  <Typography variant="subtitle2">
                    {user.name || "Anonymous"}
                  </Typography>
                  <Typography variant="caption" display="block">
                    {user.current ? "Your" : "Other user"} location
                  </Typography>
                  <Typography variant="caption" display="block">
                    {user.latitude.toFixed(6)}, {user.longitude.toFixed(6)}
                  </Typography>
                </Box>
              </Box>
            </Popup>
          </Marker>
        ))}

        {Object.entries(ranks).map(([taxiId, taxi]) => (
          <Marker
            key={taxiId}
            position={[taxi.latitude, taxi.longitude]}
            icon={taxiCon}
          >
            <Popup>
              <Typography variant="body2">
                Taxi Rank
                <br />
                {taxi.latitude.toFixed(6)}, {taxi.longitude.toFixed(6)}
              </Typography>
            </Popup>
          </Marker>
        ))}

        {Object.entries(buses).map(([busId, bus]) => (
          <Marker
            key={busId}
            position={[bus.latitude, bus.longitude]}
            icon={busCon}
          >
            <Popup>
              <Typography variant="body2">
                Bus stop
                <br />
                {bus.latitude.toFixed(6)}, {bus.longitude.toFixed(6)}
              </Typography>
            </Popup>
          </Marker>
        ))}
        {Object.entries(crimeAreas).map(([idx, crime]) => (
          <Circle
            key={idx}
            center={[crime.latitude, crime.longitude]}
            pathOptions={{
              color: getShadeOfRed(crime.count),
              fillColor: getShadeOfRed(crime.count),
              fillOpacity: 0.5,
            }}
            radius={30} // 30 meters
          >
            <Popup>
              <Typography variant="body2">
                Crime Area
                <br />
                {crime.latitude.toFixed(6)}, {crime.longitude.toFixed(6)}
                <br />
                Reports: {crime.count}
              </Typography>
            </Popup>
          </Circle>
        ))}
      </MapContainer>

      {/* Side panel */}
      <Paper
        sx={{
          position: "absolute",
          top: 16,
          left: panelOpen ? 16 : -320, // slide offscreen when closed
          transition: "left 0.3s",
          zIndex: 1000,
          p: 2,
          borderRadius: 2,
          boxShadow: 3,
          background: "rgba(255, 255, 255, 0.9)",
          backdropFilter: "blur(5px)",
          width: 300,
          maxHeight: "80vh",
          overflow: "auto",
        }}
      >
        {/* Toggle button */}
        <Box display="flex" justifyContent="flex-end" mb={1}>
          <IconButton size="small" onClick={() => setPanelOpen(!panelOpen)}>
            {panelOpen ? <ChevronLeft /> : <ChevronRight />}
          </IconButton>
        </Box>

        <Box display="flex" alignItems="center" gap={1} mb={2}>
          <LocationOn color="primary" />
          <Typography variant="h6" color="primary" sx={{ flexGrow: 1 }}>
            Active Trackers
          </Typography>
          <IconButton onClick={refreshData} size="small" disabled={loading}>
            <Refresh fontSize="small" />
          </IconButton>
        </Box>

        {loading ? (
          <Box display="flex" justifyContent="center" p={2}>
            <CircularProgress size={24} />
          </Box>
        ) : Object.keys(users).length === 0 ? (
          <Typography
            variant="body2"
            color="text.secondary"
            textAlign="center"
            p={2}
          >
            No active broadcasts
          </Typography>
        ) : (
          <List dense sx={{ pt: 0 }}>
            {Object.entries(users).map(([userId, user]) => (
              <ListItem key={userId} sx={{ py: 0.5 }}>
                <ListItemAvatar>
                  <Avatar
                    sx={{
                      bgcolor: user.current ? "#4caf50" : "#2196f3",
                      width: 32,
                      height: 32,
                    }}
                  >
                    {user.name?.charAt(0) || "?"}
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={user.name || "Anonymous"}
                  secondary={
                    <>
                      {user.latitude.toFixed(6)}, {user.longitude.toFixed(6)}
                      {user.isSimulated && (
                        <Box component="span" ml={1}>
                          <Shuffle fontSize="inherit" color="success" />
                        </Box>
                      )}
                    </>
                  }
                />
              </ListItem>
            ))}
          </List>
        )}
      </Paper>
    </Box>
  );
}
