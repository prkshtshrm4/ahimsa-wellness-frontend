import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../src/auth.jsx';
import { LangProvider } from './lang.jsx';
import App from './App.jsx';
import './style.css';

createRoot(document.getElementById('root')).render(
  <BrowserRouter basename="/staff"><LangProvider><AuthProvider><App /></AuthProvider></LangProvider></BrowserRouter>
);
