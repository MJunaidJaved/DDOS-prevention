
export const MODEL_FEATURES = {
  model_a: [
    "Dst Port",
    "Protocol",
    "Flow Byts/s",
    "Flow Pkts/s",
    "Flow IAT Max",
    "Flow IAT Min",
    "Bwd IAT Max",
    "Bwd IAT Min",
    "Fwd PSH Flags",
    "Fwd Header Len",
    "Bwd Header Len",
    "Bwd Pkts/s",
    "Pkt Len Max",
    "Pkt Len Var",
    "RST Flag Cnt",
    "PSH Flag Cnt",
    "ACK Flag Cnt",
    "URG Flag Cnt",
    "CWE Flag Count",
    "Down/Up Ratio",
    "Init Fwd Win Byts",
    "Init Bwd Win Byts",
    "Fwd Seg Size Min",
    "Active Max",
    "Idle Std",
    "Win_Byts_Ratio",
    "Payload_Density"
  ],

  model_b: [
    "ACK Flag Cnt",
    "PSH Flag Cnt",
    "CWE Flag Count",
    "RST Flag Cnt",
    "Fwd PSH Flags",
    "URG Flag Cnt",
    "Down/Up Ratio",
    "Fwd Header Len",
    "Pkt Len Max",
    "Bwd Header Len",
    "Pkt Len Var",
    "Flow IAT Min",
    "Flow IAT Max",
    "Flow Pkts/s",
    "Bwd Pkts/s",
    "Flow Byts/s",
    "Bwd IAT Max",
    "Bwd IAT Min",
    "Active Max",
    "Idle Std",
    "Payload_Density"
  ]
};

export const MODEL_DETAILS = {
  model_a: {
    name: "Model A",
    algorithm: "Random Forest",
    features: 27
  },

  model_b: {
    name: "Model B",
    algorithm: "LightGBM",
    features: 21
  }
};
