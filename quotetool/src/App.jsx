import { Routes, Route } from 'react-router-dom';
import QuoteTool from './components/QuoteTool.jsx';
import Admin from './components/Admin.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<QuoteTool />} />
      <Route path="/admin" element={<Admin />} />
    </Routes>
  );
}
