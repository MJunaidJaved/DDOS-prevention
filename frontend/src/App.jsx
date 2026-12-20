
import { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

import Dashboard from "./pages/Dashboard";
import Predict from "./pages/Predict";
import BatchPredict from "./pages/BatchPredict";
import ModelInfo from "./pages/ModelInfo";

export default function App() {

  // Model B is selected by default
  const [selectedModel, setSelectedModel] = useState("model_b");

  return (
    <BrowserRouter>
      <div className="app-layout">

        <Sidebar />

        <main className="main-area">

          <Header selectedModel={selectedModel} />

          <Routes>

            <Route
              path="/"
              element={
                <Dashboard selectedModel={selectedModel} />
              }
            />

            <Route
              path="/predict"
              element={
                <Predict
                  selectedModel={selectedModel}
                  setSelectedModel={setSelectedModel}
                />
              }
            />

            <Route
              path="/batch"
              element={
                <BatchPredict
                  selectedModel={selectedModel}
                  setSelectedModel={setSelectedModel}
                />
              }
            />

            <Route
              path="/model-info"
              element={
                <ModelInfo selectedModel={selectedModel} />
              }
            />

          </Routes>

        </main>
      </div>
    </BrowserRouter>
  );
}
