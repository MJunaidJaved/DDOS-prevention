
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Sidebar from "./components/Sidebar";

import Dashboard from "./pages/Dashboard";
import Predict from "./pages/Predict";
import BatchPredict from "./pages/BatchPredict";
import ModelInfo from "./pages/ModelInfo";
import History from "./pages/History";

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar />

        <main className="main-area">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/predict" element={<Predict />} />
            <Route path="/batch" element={<BatchPredict />} />
            <Route path="/history" element={<History />} />
            <Route path="/model-info" element={<ModelInfo />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
