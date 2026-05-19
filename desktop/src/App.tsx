import { Routes, Route } from 'react-router-dom';
import Dashboard from './Dashboard';
import Timer from './Timer';
import CallPopup from './CallPopup';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/timer" element={<Timer />} />
      <Route path="/call" element={<CallPopup />} />
    </Routes>
  );
}

export default App;
