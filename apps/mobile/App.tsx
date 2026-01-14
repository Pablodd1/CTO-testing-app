import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity } from 'react-native';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Vital Signs Suite</Text>
      <TouchableOpacity style={styles.button}>
        <Text style={styles.buttonText}>Start Measurement</Text>
      </TouchableOpacity>
      <View style={styles.metrics}>
        <Text>Heart Rate: -- BPM</Text>
        <Text>Breathing Rate: -- BR</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#007aff',
    padding: 15,
    borderRadius: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  metrics: {
    marginTop: 30,
  }
});
