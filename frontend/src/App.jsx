
import { BrowserRouter, Routes, Route } from "react-router-dom";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

import Dashboard from "./pages/Dashboard";
import Predict from "./pages/Predict";
import BatchPredict from "./pages/BatchPredict";
import ModelInfo from "./pages/ModelInfo";

export default function App() {
  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar />

        <main className="main-area">
          <Header />

          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/predict" element={<Predict />} />
            <Route path="/batch" element={<BatchPredict />} />
            <Route path="/model-info" element={<ModelInfo />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
