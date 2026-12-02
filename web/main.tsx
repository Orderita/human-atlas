import {createRoot} from 'react-dom/client';
import Home from '../app/page';
import '../app/globals.css';
import '../app/ostazi.css';
import {connectTelegram} from './telegram';
connectTelegram();
createRoot(document.getElementById('root')!).render(<Home/>);
