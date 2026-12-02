import { createRoot } from 'react-dom/client';
import { getLegacyWorldReturn, siteBase } from '../config/sitePaths';
import { Laboratory } from './Laboratory';
import { readProjects } from './catalog';
import './laboratory.css';

const legacyReturn = getLegacyWorldReturn(location.search, location.hash);
if (legacyReturn) {
  location.replace(legacyReturn);
} else {
  const root = createRoot(document.getElementById('root')!);
  root.render(<Laboratory status="loading" />);
  fetch(`${siteBase}data/projects.json`).then(response => {
    if (!response.ok) throw new Error(`Catalog HTTP ${response.status}`);
    return response.json();
  }).then(result => {
    root.render(<Laboratory status="ready" projects={readProjects(result)} />);
  }).catch(error => {
    console.error('Project Laboratory:', error);
    root.render(<Laboratory status="error" />);
  });
}
