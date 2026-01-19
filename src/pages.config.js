import Dashboard from './pages/Dashboard';
import Events from './pages/Events';
import Home from './pages/Home';
import Settings from './pages/Settings';
import RevenueDashboard from './pages/RevenueDashboard';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "Events": Events,
    "Home": Home,
    "Settings": Settings,
    "RevenueDashboard": RevenueDashboard,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};