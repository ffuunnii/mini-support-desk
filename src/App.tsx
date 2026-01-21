import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import TicketListPage from "./pages/TicketListPage";
import TicketDetailPage from "./pages/TicketDetailPage";
import CreateTicketPage from "./pages/CreateTicketPage";
import { NotFound } from "./components/NotFound";
import Navigation from "./components/Navigation";
import { ApiHealthIndicator } from "./components/ApiHealthIndicator";
import { GlobalToast } from "./components/Toast";

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex flex-col min-h-screen bg-background antialiased">
        <GlobalToast />
        <Navigation />

        <main className="flex-1 container mx-auto py-8 px-4">
          <Routes>
            <Route path="/" element={<Navigate to="/tickets" replace />} />
            <Route path="/tickets" element={<TicketListPage />} />
            <Route path="/tickets/new" element={<CreateTicketPage />} />
            <Route path="/tickets/:id" element={<TicketDetailPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>

        <footer className="border-t">
          <div className="container mx-auto px-4 h-16 flex items-center justify-between text-sm text-muted-foreground">
            <p>© 2026 SupportDesk</p>
            <ApiHealthIndicator />
            <div className="flex gap-4">
              <span className="hover:text-primary cursor-pointer">Privacy</span>
              <span className="hover:text-primary cursor-pointer">Terms</span>
            </div>
          </div>
        </footer>
      </div>
    </BrowserRouter>
  );
}
