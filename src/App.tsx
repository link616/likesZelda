import { RouterProvider, createBrowserRouter, Outlet } from 'react-router-dom';
import TopBar from '@/components/TopBar';
import Home from '@/pages/Home';
import Settings from '@/pages/Settings';

function Layout() {
  return (
    <div className="min-h-screen bg-ink-950 text-paper">
      <TopBar />
      <Outlet />
      <footer className="text-center py-4 text-[10px] text-gold/30">
        chessgame.com · 多AI象棋对战平台
      </footer>
    </div>
  );
}

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/settings', element: <Settings /> },
    ],
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
