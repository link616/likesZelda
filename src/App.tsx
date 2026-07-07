import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import TopBar from '@/components/TopBar';
import Home from '@/pages/Home';
import Settings from '@/pages/Settings';

export default function App() {
  return (
    <Router>
      <div className="min-h-screen flex flex-col">
        <TopBar />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}
