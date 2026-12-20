
export const sampleBenign = {
  "Fwd Header Len": 136,
  "Pkt Len Max": 935,
  "Bwd Header Len": 136,
  "Pkt Len Var": 103725.9,
  "Flow IAT Min": 83,
  "Flow IAT Max": 4330043,
  "Flow Pkts/s": 352.22,
  "Bwd Pkts/s": 176.11,
  "Flow Byts/s": 5200,
  "Bwd IAT Max": 3000000,
  "Bwd IAT Min": 50,
  "ACK Flag Cnt": 1,
  "PSH Flag Cnt": 1,
  "CWE Flag Count": 0,
  "Active Max": 0,
  "Down/Up Ratio": 1,
  "Idle Std": 0,
  "RST Flag Cnt": 0,
  "Fwd PSH Flags": 0,
  "URG Flag Cnt": 0,
  "Payload_Density": 3.43
};

export const sampleDdos = {
  "Fwd Header Len": 40,
  "Pkt Len Max": 46,
  "Bwd Header Len": 20,
  "Pkt Len Var": 261.33,
  "Flow IAT Min": 4,
  "Flow IAT Max": 12627,
  "Flow Pkts/s": 1825.73,
  "Bwd Pkts/s": 912.86,
  "Flow Byts/s": 84000,
  "Bwd IAT Max": 10000,
  "Bwd IAT Min": 2,
  "ACK Flag Cnt": 0,
  "PSH Flag Cnt": 0,
  "CWE Flag Count": 0,
  "Active Max": 0,
  "Down/Up Ratio": 0,
  "Idle Std": 0,
  "RST Flag Cnt": 0,
  "Fwd PSH Flags": 0,
  "URG Flag Cnt": 0,
  "Payload_Density": 0.75
};

export const initialPredictions = [
  { id: 1, time: "12:04:01", port: 80, packets: 352, result: "Benign", confidence: 99.7 },
  { id: 2, time: "12:04:02", port: 443, packets: 1825, result: "DDoS", confidence: 97.2 },
  { id: 3, time: "12:04:03", port: 8080, packets: 120, result: "Benign", confidence: 98.5 },
  { id: 4, time: "12:04:04", port: 80, packets: 2100, result: "DDoS", confidence: 96.4 },
  { id: 5, time: "12:04:05", port: 443, packets: 290, result: "Benign", confidence: 99.1 }
];

export const initialTraffic = Array.from({ length: 12 }, (_, i) => ({
  time: `${String(i * 5).padStart(2, "0")}s`,
  benign: 200 + Math.floor(Math.random() * 300),
  ddos: 20 + Math.floor(Math.random() * 100)
}));
