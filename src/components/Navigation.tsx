import { Link } from "react-router-dom";
import { Plus, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { lastSearchSignal } from "@/store";
import { effect } from "@preact/signals-react";
import { useEffect, useState } from "react";

interface NavLinksProps {
  searchPath: string;
  onClose: () => void;
  mobile?: boolean;
}

const NavLinks = ({ searchPath, onClose, mobile = false }: NavLinksProps) => (
  <Link
    to={`/tickets${searchPath}`}
    className={`text-sm font-medium transition-colors hover:text-primary ${
      mobile ? "text-center text-lg py-2" : "text-muted-foreground"
    }`}
    onClick={onClose}
  >
    Tickets
  </Link>
);

export default function Navigation() {
  const [searchPath, setSearchPath] = useState(lastSearchSignal.peek());
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const dispose = effect(() => {
      setSearchPath(lastSearchSignal.value);
    });
    return dispose;
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background shadow-sm">
      <div className="container flex h-16 items-center justify-between mx-auto px-4">
        <div className="flex items-center gap-10">
          <Link to="/tickets" className="flex items-center space-x-2">
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect width="32" height="32" rx="8" fill="#00d9c0" />
              <path
                d="M10 16L14 20L22 12"
                stroke="white"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="font-bold text-xl tracking-tight">
              Support<span className="text-[#00d9c0]">Desk</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center">
            <NavLinks
              searchPath={searchPath}
              onClose={() => setIsOpen(false)}
            />
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <Link to="/tickets/new" className="hidden md:block">
            <Button className="bg-[#00d9c0] hover:bg-[#00b8a3] text-white gap-2 font-semibold px-5">
              <Plus className="h-4 w-4 stroke-[3px]" />
              New Ticket
            </Button>
          </Link>

          <div className="md:hidden">
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right">
                <nav className="flex flex-col gap-4 mt-8 p-4">
                  {/* 3. Pass props for mobile view */}
                  <NavLinks
                    mobile
                    searchPath={searchPath}
                    onClose={() => setIsOpen(false)}
                  />
                  <Link to="/tickets/new" onClick={() => setIsOpen(false)}>
                    <Button className="w-full bg-[#00d9c0] text-white">
                      <Plus className="mr-2 h-4 w-4" /> New Ticket
                    </Button>
                  </Link>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
