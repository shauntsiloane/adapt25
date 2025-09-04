// src/LocationTracker.jsx
import React, { useEffect, useState } from "react";
import {  doc, setDoc, serverTimestamp, collection, getDocs, updateDoc} from "firebase/firestore";
import { database } from "./firebase";
import { getDeviceId } from "./deviceId";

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

// Haversine distance in KM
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
const LocationTracker = () => {
  const [isSharing, setIsSharing] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);

  useEffect(() => {
    const deviceId = getDeviceId();
    let intervalId;

    if (isSharing) {
      // Update Firestore: this device is sharing
      setDoc(doc(database, "address", deviceId), { isSharing: true }, { merge: true });

      // Start interval to update location every 2 seconds
      intervalId = setInterval(() => {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            async (position) => {
              const { latitude, longitude, accuracy } = position.coords;
              setCurrentLocation({ latitude, longitude });

              try {
                await setDoc(
                  doc(database, "address", deviceId),
                  {
                    latitude,
                    longitude,
                    accuracy,
                    isSharing: true,
                    timestamp: serverTimestamp(),
                  },
                  { merge: true }
                );
              } catch (err) {
                console.error("Error saving location:", err);
              }
            },
            (error) => {
              console.error("Error getting location:", error);
            },
            { enableHighAccuracy: true, timeout: 10000 }
          );
        }
      }, 2000);
    } else {
      // Mark as not sharing
      setDoc(doc(database, "address", deviceId), { isSharing: false }, { merge: true });
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isSharing]);

  // Generate + update mock users in Firestore every 2s
  useEffect(() => {
    if (!currentLocation || !isSharing) return;

    // Define constant mock user IDs
    const mockUsers = ["mock_user_1", "mock_user_2", "mock_user_3"];

    // Assign them random positions once (within 5km)
    const initialPositions = mockUsers.map((id) => ({
      id,
      ...generateRandomPoint(currentLocation.latitude, currentLocation.longitude, 1),
    }));

    let intervalId = setInterval(() => {
      initialPositions.forEach(async (user) => {
        try {
          await setDoc(
            doc(database, "address", user.id),
            {
              latitude: user.latitude,
              longitude: user.longitude,
              accuracy: Math.floor(Math.random() * 15) + 1, // random accuracy 5–20m
              isSharing: true,
              timestamp: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (err) {
          console.error("Error updating mock user:", err);
        }
      });
    }, 2000);

    return () => clearInterval(intervalId);
  }, [currentLocation, isSharing]);

   // Add taxi function
  const addTaxi = async () => {
    if (!currentLocation) {
      alert("Current location not available yet.");
      return;
    }

    try {
      const taxiCol = collection(database, "taxiRank");
      const snapshot = await getDocs(taxiCol);

      // Check if any taxi is within 500 meters (0.5 km)
      let isNearby = false;
      snapshot.forEach((doc) => {
        const data = doc.data();
        const distance = getDistanceKm(
          currentLocation.latitude,
          currentLocation.longitude,
          data.latitude,
          data.longitude
        );
        if (distance <= 0.5) {
          isNearby = true;
        }
      });

      if (isNearby) {
        alert("This spot is already classified as a taxi rank.");
        return;
      }

      // Add new taxi document with static location
      const newTaxiDoc = doc(taxiCol); // auto-generated ID
      await setDoc(newTaxiDoc, {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        timestamp: serverTimestamp(),
      });

      alert("New taxi rank added successfully!");
    } catch (err) {
      console.error("Error adding taxi:", err);
      alert("Failed to add taxi. Check console for details.");
    }
  };

    const addBus = async () => {
    if (!currentLocation) {
      alert("Current location not available yet.");
      return;
    }

    try {
      const busCol = collection(database, "busRank");
      const snapshot = await getDocs(busCol);

      // Check if any taxi is within 500 meters (0.5 km)
      let isNearby = false;
      snapshot.forEach((doc) => {
        const data = doc.data();
        const distance = getDistanceKm(
          currentLocation.latitude,
          currentLocation.longitude,
          data.latitude,
          data.longitude
        );
        if (distance <= 0.5) {
          isNearby = true;
        }
      });

      if (isNearby) {
        alert("This spot is already classified as a bus stop.");
        return;
      }

      // Add new taxi document with static location
      const newBusDoc = doc(busCol); // auto-generated ID
      await setDoc(newBusDoc, {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        timestamp: serverTimestamp(),
      });

      alert("New bus stop added successfully!");
    } catch (err) {
      console.error("Error adding bus stop:", err);
      alert("Failed to add bus stop. Check console for details.");
    }
  };
  const reportArea = async () => {
  if (!currentLocation) {
    alert("Current location not available yet.");
    return;
  }

  try {
    const crimeCol = collection(database, "crime");
    const snapshot = await getDocs(crimeCol);

    let nearbyDoc = null;

    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const distance = getDistanceKm(
        currentLocation.latitude,
        currentLocation.longitude,
        data.latitude,
        data.longitude
      );
      if (distance <= 0.02) {
        nearbyDoc = { id: docSnap.id, ...data };
      }
    });

    if (nearbyDoc) {
      // ✅ Update count if nearby area exists
      const crimeRef = doc(database, "crime", nearbyDoc.id);
      await updateDoc(crimeRef, {
        count: (nearbyDoc.count || 0) + 1,
        timestamp: serverTimestamp(),
      });
      alert("Area already reported. Count increased!");
      return;
    }

    // ✅ Otherwise, create a new document
    const newCrimeDoc = doc(crimeCol); // auto-generated ID
    await setDoc(newCrimeDoc, {
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
      timestamp: serverTimestamp(),
      count: 1,
    });
    alert("New area highlighted successfully!");
  } catch (err) {
    console.error("Error adding crime area:", err);
    alert("Failed to highlight area. Check console for details.");
  }
};

  return (
    <div>
      <p>
        📍 Location sharing is <strong>{isSharing ? "ON" : "OFF"}</strong>
      </p>
      <button
        onClick={() => setIsSharing(!isSharing)}
        className="px-4 py-2 bg-blue-500 text-white rounded"
      >
        {isSharing ? "Stop Sharing" : "Start Sharing"}
      </button>

        <button
        onClick={addTaxi}
        className="px-4 py-2 bg-green-500 text-white rounded"
      >
        Add Taxi
      </button>
      <button
        onClick={addBus}
        className="px-4 py-2 bg-green-500 text-white rounded"
      >
        Add Bus
      </button>
       <button
        onClick={reportArea}
        className="px-4 py-2 bg-green-500 text-white rounded"
      >
        Report area
      </button>
    </div>
  );
};

export default LocationTracker;
