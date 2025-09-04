// src/RandomUsers.js
import React, { useEffect, useState } from "react";

// Utility: Haversine distance in KM
const getDistanceKm = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.asin(Math.sqrt(a));
  return R * c;
};

// Utility: generate random point within a radius
const generateRandomPoint = (lat, lon, radiusKm) => {
  const r = radiusKm / 111; // degrees latitude
  const u = Math.random();
  const v = Math.random();
  const w = r * Math.sqrt(u);
  const t = 2 * Math.PI * v;
  const newLat = lat + w * Math.cos(t);
  const newLon = lon + w * Math.sin(t) / Math.cos((lat * Math.PI) / 180);
  return { latitude: newLat, longitude: newLon };
};

const RandomUsers = ({ currentLat, currentLon }) => {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    if (!currentLat || !currentLon) return;

    let generated = [];

    // 3 users at 5km
    for (let i = 0; i < 3; i++) {
      generated.push({
        id: `user_5km_${i}`,
        ...generateRandomPoint(currentLat, currentLon, 5),
      });
    }

    // 3 users at 10km
    for (let i = 0; i < 3; i++) {
      generated.push({
        id: `user_10km_${i}`,
        ...generateRandomPoint(currentLat, currentLon, 10),
      });
    }

    // 3 users at 15km
    for (let i = 0; i < 3; i++) {
      generated.push({
        id: `user_15km_${i}`,
        ...generateRandomPoint(currentLat, currentLon, 15),
      });
    }

    // Filter: only keep within 5km
    const nearby = generated.filter((u) => {
      const dist = getDistanceKm(
        currentLat,
        currentLon,
        u.latitude,
        u.longitude
      );
      return dist <= 5;
    });

    setUsers(nearby);
  }, [currentLat, currentLon]);

  return (
    <div>
      <h3>Users within 5km</h3>
      {users.length === 0 ? (
        <p>No users found in 5km radius.</p>
      ) : (
        <ul>
          {users.map((u) => (
            <li key={u.id}>
              {u.id}: {u.latitude.toFixed(6)}, {u.longitude.toFixed(6)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default RandomUsers;
