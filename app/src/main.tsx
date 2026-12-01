import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { WorldFoundationApp } from './app/WorldFoundationApp';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(<StrictMode><WorldFoundationApp /></StrictMode>);
