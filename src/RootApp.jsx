import React from 'react';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';

export default function RootApp() {
  return <AuthProvider><App /></AuthProvider>;
}
