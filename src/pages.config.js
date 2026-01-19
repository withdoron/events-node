import Dashboard from './pages/Dashboard';
import Events from './pages/Events';
import Home from './pages/Home';
import RevenueDashboard from './pages/RevenueDashboard';
import Settings from './pages/Settings';
import CheckIn from './pages/CheckIn';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "Events": Events,
    "Home": Home,
    "RevenueDashboard": RevenueDashboard,
    "Settings": Settings,
    "CheckIn": CheckIn,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};