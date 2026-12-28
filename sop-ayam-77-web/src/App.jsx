import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import OrderPage from './pages/OrderPage';
import OpsPage from './pages/OpsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<OrderPage />} />
      <Route path="/ops" element={<OpsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
