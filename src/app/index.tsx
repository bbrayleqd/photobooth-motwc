import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Image, SafeAreaView, ActivityIndicator } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';

export default function App() {
  const [facing, setFacing] = useState('front');
  const [permission, requestPermission] = useCameraPermissions();
  const [mediaPermission, requestMediaPermission] = MediaLibrary.usePermissions();
  
  const [countdown, setCountdown] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [sessionActive, setSessionActive] = useState(false);
  const [flash, setFlash] = useState(false);
  const [printing, setPrinting] = useState(false);
  
  const cameraRef = useRef(null);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      requestPermission();
    }
    if (mediaPermission && !mediaPermission.granted && mediaPermission.canAskAgain) {
      requestMediaPermission();
    }
  }, [permission, mediaPermission]);

  if (!permission || !mediaPermission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0A0A0A" />
      </View>
    );
  }

  if (!permission.granted || !mediaPermission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>We need your permission to use the camera and save photos.</Text>
        <TouchableOpacity style={styles.btn} onPress={() => { requestPermission(); requestMediaPermission(); }}>
          <Text style={styles.btnText}>Grant Permissions</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const toggleCameraFacing = () => {
    setFacing(current => (current === 'back' ? 'front' : 'back'));
  };

  const startSession = async () => {
    setSessionActive(true);
    setPhotos([]);
    let newPhotos = [];
    
    // Take 3 photos
    for (let i = 0; i < 3; i++) {
      for (let c = 3; c > 0; c--) {
        setCountdown(c);
        await new Promise(r => setTimeout(r, 1000));
      }
      setCountdown(null);
      setFlash(true);
      
      if (cameraRef.current) {
        try {
          const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
          newPhotos.push(photo.uri);
          setPhotos([...newPhotos]);
        } catch (e) {
          console.error(e);
        }
      }
      
      setTimeout(() => setFlash(false), 150);
      if (i < 2) await new Promise(r => setTimeout(r, 1000));
    }
  };

  const saveToLibrary = async () => {
    setPrinting(true);
    try {
      // In a real app you'd composite these photos together into a single strip using react-native-view-shot
      // Here we just save the first photo as a placeholder for the print action
      if (photos.length > 0) {
        await MediaLibrary.saveToLibraryAsync(photos[0]);
      }
      alert('Photo saved to iPad Library!');
    } catch (e) {
      console.error(e);
      alert('Failed to save photo.');
    } finally {
      setPrinting(false);
      setSessionActive(false);
      setPhotos([]);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {flash && <View style={styles.flashOverlay} />}
      
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Text style={styles.title}>Mirror on the Wall</Text>
        {!sessionActive && photos.length === 0 && (
          <TouchableOpacity onPress={toggleCameraFacing} style={styles.flipBtn}>
            <Text style={styles.flipBtnText}>Flip Camera (Try for USB)</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.main}>
        {photos.length === 3 && !sessionActive ? (
          // Preview Screen
          <View style={styles.previewContainer}>
            <View style={styles.strip}>
              {photos.map((uri, idx) => (
                <Image key={idx} source={{ uri }} style={styles.previewImg} />
              ))}
            </View>
            <View style={styles.actions}>
              <TouchableOpacity style={styles.btnSecondary} onPress={() => { setPhotos([]); setSessionActive(false); }}>
                <Text style={styles.btnTextSecondary}>Retake</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.btn} onPress={saveToLibrary}>
                <Text style={styles.btnText}>{printing ? 'Saving...' : 'Save & Print'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          // Camera Screen
          <View style={styles.cameraContainer}>
            <CameraView 
              ref={cameraRef} 
              style={styles.camera} 
              facing={facing} 
              animateShutter={false}
            >
              {countdown !== null && (
                <View style={styles.countdownOverlay}>
                  <Text style={styles.countdownText}>{countdown}</Text>
                </View>
              )}
            </CameraView>
            
            {!sessionActive && (
              <TouchableOpacity style={styles.captureBtn} onPress={startSession}>
                <Text style={styles.btnText}>Start Photo Booth</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ffffff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  text: { fontSize: 16, marginBottom: 20, textAlign: 'center', color: '#0A0A0A' },
  topBar: { padding: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderColor: 'rgba(0,0,0,0.1)' },
  title: { fontSize: 20, fontWeight: 'bold', fontFamily: 'Georgia' },
  flipBtn: { padding: 10 },
  flipBtnText: { color: '#666', fontSize: 14 },
  main: { flex: 1, padding: 20 },
  cameraContainer: { flex: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: '#000', position: 'relative' },
  camera: { flex: 1 },
  countdownOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.2)' },
  countdownText: { fontSize: 120, fontWeight: 'bold', color: '#fff', textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: {width: 0, height: 4}, textShadowRadius: 10 },
  captureBtn: { position: 'absolute', bottom: 40, alignSelf: 'center', backgroundColor: '#0A0A0A', paddingVertical: 16, paddingHorizontal: 40, borderRadius: 30 },
  btn: { backgroundColor: '#0A0A0A', paddingVertical: 16, paddingHorizontal: 30, borderRadius: 8 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '600', textTransform: 'uppercase' },
  btnSecondary: { backgroundColor: 'transparent', paddingVertical: 16, paddingHorizontal: 30, borderRadius: 8, borderWidth: 1, borderColor: '#0A0A0A' },
  btnTextSecondary: { color: '#0A0A0A', fontSize: 16, fontWeight: '600', textTransform: 'uppercase' },
  flashOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: '#fff', zIndex: 100 },
  previewContainer: { flex: 1, flexDirection: 'row', gap: 40, alignItems: 'center', justifyContent: 'center' },
  strip: { backgroundColor: '#fff', padding: 20, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 20, shadowOffset: {width: 0, height: 10}, gap: 10 },
  previewImg: { width: 200, height: 150, backgroundColor: '#eee' },
  actions: { gap: 20 }
});
