import { useEffect, useState } from 'react';
import Sidebar, { BrandMark } from './components/Sidebar';
import { MenuIcon } from './components/icons';
import useRoute from './hooks/useRoute';
import Dashboard from './pages/Dashboard';
import DeploymentDetails from './pages/DeploymentDetails';
import NewDeployment from './pages/NewDeployment';
import { hrefs } from './utils/routes';

function NotFound() {
  return (
    <div className="empty">
      <h2>Page not found</h2>
      <p>This address doesn't match any page in Deployer.</p>
      <a className="button primary" href={hrefs.dashboard}>
        Go to dashboard
      </a>
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    setNavOpen(false);
    window.scrollTo(0, 0);
  }, [route.name, route.id]);

  let page;
  switch (route.name) {
    case 'dashboard':
      page = <Dashboard />;
      break;
    case 'new':
      page = <NewDeployment />;
      break;
    case 'details':
      page = <DeploymentDetails key={route.id} id={route.id} />;
      break;
    default:
      page = <NotFound />;
  }

  return (
    <div className="shell">
      <Sidebar activeRoute={route.name} open={navOpen} onClose={() => setNavOpen(false)} />
      <div className="main">
        <header className="topbar">
          <button type="button" className="icon-button" onClick={() => setNavOpen(true)} aria-label="Open navigation">
            <MenuIcon size={20} />
          </button>
          <a className="brand" href={hrefs.dashboard}>
            <BrandMark />
            <span>Deployer</span>
          </a>
        </header>
        <main className="content">{page}</main>
      </div>
    </div>
  );
}
