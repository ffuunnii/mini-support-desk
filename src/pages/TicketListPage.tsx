import { useState, useEffect, useCallback } from "react";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";
import { useTickets } from "@/hooks/useTickets";
import { X } from "lucide-react";
import {
  type Status,
  type Priority,
  PRIORITY_MAP,
  STATUS_MAP,
} from "@/api/types";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ChevronUp, ChevronDown, Search } from "lucide-react";
import { updateLastSearch } from "@/store";
import { TruncatedTitle } from "@/components/TruncatedTitle";

export default function TicketListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { search } = useLocation();
  const [searchTerm, setSearchTerm] = useState(searchParams.get("q") || "");

  const params = {
    page: searchParams.get("page") || "1",
    pageSize:
      searchParams.get("pageSize") ||
      import.meta.env.VITE_TICKETLIST_PAGE_SIZE ||
      "10",
    status: searchParams.get("status") || undefined,
    priority: searchParams.get("priority") || undefined,
    q: searchParams.get("q") || "",
    sort: searchParams.get("sort") || "createdAt:desc",
  };

  const { data, isLoading, isError } = useTickets(params);

  useEffect(() => {
    // Save the current ?page=1&q=... string to the global signal
    updateLastSearch(search);
  }, [search]);

  const updateFilters = useCallback(
    (updates: Record<string, string | undefined>, replace = false) => {
      // Added replace param
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          let hasChanged = false;

          Object.entries(updates).forEach(([key, value]) => {
            const current = next.get(key) || undefined;
            if (value !== current) {
              hasChanged = true;
              if (value) next.set(key, value);
              else next.delete(key);
            }
          });

          if (hasChanged && !updates.page) {
            next.set("page", "1");
          }

          return next.toString() === prev.toString() ? prev : next;
        },
        { replace: replace }, // Use the flag here
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    const handler = setTimeout(
      () => {
        updateFilters({ q: searchTerm || undefined }, true); // Pass true here
      },
      parseInt(import.meta.env.VITE_TICKETLIST_SEARCH_DEBOUNCE_MS) || 400,
    );
    return () => clearTimeout(handler);
  }, [searchTerm, updateFilters]);

  const toggleSort = () => {
    const isDesc = params.sort === "createdAt:desc";
    updateFilters({ sort: isDesc ? "createdAt:asc" : "createdAt:desc" });
  };

  const handleClearFilters = () => {
    // Reset to default state
    navigate("/tickets", { replace: true });
    updateLastSearch("");
    setSearchTerm("");
  };

  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  };

  if (isError)
    return (
      <div className="p-8 text-destructive">
        Error loading tickets. Please check your connection.
      </div>
    );

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-end gap-4 rounded-lg">
        {/* Search Section */}
        <div className="space-y-2 flex-1 min-w-[200px] max-w-sm">
          <label className="text-sm font-medium">Search</label>
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search tickets..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Status Section */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Status</label>
          <Select
            value={params.status || "all"}
            onValueChange={(v) =>
              updateFilters({ status: v === "all" ? undefined : v })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {Object.entries(STATUS_MAP).map(([key, { label }]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Priority Section */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Priority</label>
          <Select
            value={params.priority || "all"}
            onValueChange={(v) =>
              updateFilters({ priority: v === "all" ? undefined : v })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="All Priorities" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Priorities</SelectItem>
              {Object.entries(PRIORITY_MAP).map(([key, { label }]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Clear All Filters Button */}
        <button
          type="button"
          onClick={handleClearFilters}
          className="ml-auto mb-2 text-sm font-medium text-muted-foreground hover:text-destructive flex items-center gap-1.5 transition-colors underline-offset-4 hover:underline"
        >
          <X className="h-4 w-4" />
          Clear all filters
        </button>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">ID</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Priority</TableHead>
              <TableHead
                className="cursor-pointer select-none"
                onClick={toggleSort}
              >
                <div className="flex items-center gap-1">
                  Created
                  {params.sort === "createdAt:desc" ? (
                    <ChevronDown size={14} />
                  ) : (
                    <ChevronUp size={14} />
                  )}
                </div>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10">
                  Loading tickets...
                </TableCell>
              </TableRow>
            ) : data?.items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10">
                  No tickets found.
                </TableCell>
              </TableRow>
            ) : (
              data?.items.map((ticket) => (
                <TableRow
                  key={ticket.id}
                  className="hover:bg-muted [&>td]:cursor-pointer"
                  onClick={() => navigate(`/tickets/${ticket.id}`)}
                >
                  <TableCell className="text-muted-foreground font-mono text-xs">
                    {ticket.id.slice(0, 8)}
                  </TableCell>
                  <TableCell className="font-medium max-w-[250px] md:max-w-[300px] overflow-hidden">
                    <TruncatedTitle
                      className="cursor-pointer"
                      text={ticket.title}
                    />
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={STATUS_MAP[ticket.status as Status].className}
                    >
                      {STATUS_MAP[ticket.status as Status].label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={
                        PRIORITY_MAP[ticket.priority as Priority].className
                      }
                    >
                      {PRIORITY_MAP[ticket.priority as Priority].label}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(ticket.createdAt)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <p className="text-sm text-muted-foreground">
            Total: {data?.total || 0} tickets
          </p>
          <Select
            value={params.pageSize}
            onValueChange={(v) => updateFilters({ pageSize: v, page: "1" })}
          >
            <SelectTrigger className="w-30 h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10 / page</SelectItem>
              <SelectItem value="20">20 / page</SelectItem>
              <SelectItem value="50">50 / page</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={params.page === "1" || isLoading}
            onClick={() =>
              updateFilters({ page: (Number(params.page) - 1).toString() })
            }
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={
              isLoading ||
              (data &&
                Number(params.page) * Number(params.pageSize) >= data.total)
            }
            onClick={() =>
              updateFilters({ page: (Number(params.page) + 1).toString() })
            }
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
