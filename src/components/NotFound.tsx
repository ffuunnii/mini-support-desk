import { FileQuestion, ArrowLeft, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface NotFoundProps {
  title?: string;
  message?: string;
  showHome?: boolean;
}

export function NotFound({ 
  title = "Page Not Found", 
  message = "The page you are looking for doesn't exist or has been moved.",
  showHome = true 
}: NotFoundProps) {
  const navigate = useNavigate();

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center animate-in fade-in zoom-in duration-300">
      <div className="bg-muted rounded-full p-6 mb-6">
        <FileQuestion className="h-12 w-12 text-muted-foreground" />
      </div>
      <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl mb-2">
        {title}
      </h1>
      <p className="text-muted-foreground max-w-[400px] mb-8">
        {message}
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <Button variant="outline" onClick={() => navigate(-1)}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Go Back
        </Button>
        {showHome && (
          <Button onClick={() => navigate("/tickets")}>
            <Home className="mr-2 h-4 w-4" />
            Ticket List
          </Button>
        )}
      </div>
    </div>
  );
}