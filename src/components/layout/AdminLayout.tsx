import { Outlet, useNavigate } from "react-router-dom";
import { Header } from "./Header";
import { Sidebar } from "./Sidebar";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";
import { initializeDatabase } from "@/integrations/firebase/seed";
import { useToast } from "@/hooks/use-toast";

export function AdminLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { toast } = useToast();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  // User info for header
  const headerUser = user ? { 
    name: user.name, 
    role: user.role as 'admin' | 'student' | 'invigilator' | 'management' 
  } : { name: "Admin", role: "admin" as const };

  // Ensure baseline collections exist (rules/halls) without requiring /setup
  useEffect(() => {
    if (!user || user.role !== 'admin') return;

    const seededKey = 'seatwise.baselineSeeded';
    if (sessionStorage.getItem(seededKey) === '1') return;

    (async () => {
      try {
        const result = await initializeDatabase({
          rules: true,
          halls: true,
          exams: false,
          students: false,
        });

        sessionStorage.setItem(seededKey, '1');

        if ((result.rules ?? 0) + (result.halls ?? 0) + (result.exams ?? 0) > 0) {
          toast({
            title: 'Database initialized',
            description: 'Rules and halls are ready. Next: import students, create subjects, then create an exam.',
          });
        }
      } catch {
        // Don't block the UI if seeding fails; admin can still use the app.
      }
    })();
  }, [toast, user]);

  return (
    <div className="flex h-screen flex-col bg-background">
      <Header user={headerUser} onLogout={handleLogout} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
