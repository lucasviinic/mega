import { renderToStaticMarkup } from 'react-dom/server';
import App from './App';

/** The page before any interaction. The browser replaces it when the app mounts. */
export const html = renderToStaticMarkup(<App />);
