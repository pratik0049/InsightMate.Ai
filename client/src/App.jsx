import React from "react";
import { Toaster } from 'react-hot-toast';
import Routes from "./Routes";

function App() {
  return (
    <>
      <Routes />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 2500,
          style: {
            background: '#0f172a', // slate-900
            color: '#e5e7eb', // gray-200
            border: '1px solid #334155', // slate-700
            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.3), 0 4px 6px -2px rgba(0,0,0,0.2)'
          },
          success: {
            iconTheme: {
              primary: '#10b981', // emerald-500
              secondary: '#0f172a'
            }
          },
          error: {
            iconTheme: {
              primary: '#ef4444', // red-500
              secondary: '#0f172a'
            }
          },
          loading: {
            style: {
              background: '#0f172a',
              color: '#e5e7eb',
              border: '1px solid #334155'
            }
          }
        }}
        containerStyle={{
          zIndex: 9999
        }}
      />
    </>
  );
}

export default App;
