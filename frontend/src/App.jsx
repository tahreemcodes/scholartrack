import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./theme";
import Calendar from "./pages/Calendar";
import Dashboard from "./pages/Dashboard";
import Documents from "./pages/Documents";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Register from "./pages/Register";
import ScholarshipDetail from "./pages/ScholarshipDetail";
import ScholarshipForm from "./pages/ScholarshipForm";
import Scholarships from "./pages/Scholarships";

const guard = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

export default function App() {
  return (
    <ThemeProvider>
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <main className="container">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/dashboard" element={guard(<Dashboard />)} />
            <Route path="/scholarships" element={guard(<Scholarships />)} />
            <Route path="/scholarships/new" element={guard(<ScholarshipForm />)} />
            <Route path="/scholarships/:id" element={guard(<ScholarshipDetail />)} />
            <Route path="/scholarships/:id/edit" element={guard(<ScholarshipForm />)} />
            <Route path="/documents" element={guard(<Documents />)} />
            <Route path="/calendar" element={guard(<Calendar />)} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
  );
}
