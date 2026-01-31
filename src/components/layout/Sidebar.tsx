import { NavLink } from "@/components/NavLink";
import { 
  LayoutDashboard, 
  Users, 
  CalendarDays,
  Building2, 
  Settings2, 
  Grid3X3,
  FileText,
  ChevronLeft,
  ChevronRight,
  UserCircle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useState } from "react";

const navItems = [
  { to: "/admin", icon: LayoutDashboard, label: "Dashboard", end: true },
  { to: "/admin/students", icon: Users, label: "Students" },
  { to: "/admin/exams", icon: CalendarDays, label: "Subjects & Exams" },
  { to: "/admin/halls", icon: Building2, label: "Exam Halls" },
  { to: "/admin/rules", icon: Settings2, label: "Seating Rules" },
  { to: "/admin/seating", icon: Grid3X3, label: "Seating Plan" },
  { to: "/admin/reports", icon: FileText, label: "Reports" },
  { to: "/admin/profile", icon: UserCircle, label: "Profile" },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside 
      className={cn(
        "flex h-full flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex h-14 items-center justify-end border-b border-sidebar-border px-3">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCollapsed(!collapsed)}
          className="h-8 w-8 text-sidebar-foreground hover:bg-sidebar-accent"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </Button>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
              "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            )}
            activeClassName="bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary hover:text-sidebar-primary-foreground"
          >
            <item.icon className="h-5 w-5 flex-shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className={cn(
        "border-t border-sidebar-border p-4",
        collapsed && "px-2"
      )}>
        {!collapsed && (
          <p className="text-xs text-sidebar-foreground/60">
            © 2026 Intelligent Exam Seating Engine
          </p>
        )}
      </div>
    </aside>
  );
}
