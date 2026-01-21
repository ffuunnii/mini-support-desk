import { useParams } from "react-router-dom";
import { useTicketDetail } from "@/hooks/useTickets";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { showToast } from "@/store";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { STATUS_MAP, type Status, type TicketComment } from "@/api/types";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NotFound } from "@/components/NotFound";
import { TruncatedTitle } from "@/components/TruncatedTitle";
import { AxiosError } from "axios";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const commentSchema = z.object({
  message: z
    .string()
    .min(2, "Comment must be at least 2 characters")
    .max(1000, "Comment is too long"),
});

type CommentFormValues = z.infer<typeof commentSchema>;

export default function TicketDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { data: result, isLoading, error } = useTicketDetail(id);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CommentFormValues>({
    resolver: zodResolver(commentSchema),
    defaultValues: { message: "" },
  });

  const statusMutation = useMutation({
    mutationFn: async (newStatus: number) => {
      return api.patch(
        `/tickets/${id}/status`,
        { status: newStatus },
        { headers: { "If-Match": result?.etag } },
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets", id] });
      showToast("Status updated");
    },
    onError: (err: unknown) => {
      if (err instanceof AxiosError && err.response?.status === 412) {
        showToast("Concurrency Error: Refreshing...", "error");
        queryClient.invalidateQueries({ queryKey: ["tickets", id] });
      } else {
        showToast("Failed to update status", "error");
      }
    },
  });

  const commentMutation = useMutation({
    mutationFn: (data: CommentFormValues) =>
      api.post(`/tickets/${id}/comments`, {
        author: "Support Agent",
        message: data.message,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets", id] });
      reset(); // Clear the textarea
      showToast("Comment added");
    },
    onError: (err: unknown) => {
      if (err instanceof AxiosError && err.response?.status === 400) {
        showToast("Invalid comment data", "error");
      } else {
        showToast("Failed to add comment", "error");
      }
    },
  });

  if (isLoading) return <TicketDetailSkeleton />;
  if (error || !result)
    return (
      <NotFound
        title="Ticket Not Found"
        message="We couldn't find a ticket with that ID. It may have been deleted or the ID is incorrect."
      />
    );

  const { data: ticket, comments } = result;

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      <Card>
        <CardHeader className="flex flex-row justify-between items-start">
          <div className="overflow-hidden">
            <h1 className="text-3xl font-bold tracking-tight w-full">
              <TruncatedTitle className="max-w-full" text={ticket.title} />
            </h1>
            <p className="text-muted-foreground font-mono text-xs">
              ID: {ticket.id}
            </p>
          </div>
          <Badge className={STATUS_MAP[ticket.status as Status].className}>
            {STATUS_MAP[ticket.status as Status].label}
          </Badge>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap">{ticket.description}</p>

          <div className="mt-6 pt-6 border-t">
            <label className="text-xs font-semibold uppercase text-muted-foreground block mb-2">
              Update Status
            </label>
            <Select
              value={ticket.status.toString()}
              onValueChange={(v) => statusMutation.mutate(parseInt(v))}
              disabled={statusMutation.isPending}
            >
              <SelectTrigger className="w-[180px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS_MAP).map(([val, { label }]) => (
                  <SelectItem key={val} value={val}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="text-xl font-bold">Comments</h2>
        <div className="space-y-4">
          {comments?.map((comment: TicketComment) => (
            <div key={comment.id} className="p-4 rounded-lg border bg-muted/20">
              <div className="flex justify-between text-xs mb-2">
                <span className="font-bold">{comment.author || "Unknown"}</span>
                <span className="text-muted-foreground">
                  {new Date(comment.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="text-sm">{comment.message}</p>
            </div>
          ))}
        </div>

        {/* Comment Form Section */}
        <form
          onSubmit={handleSubmit((data) => commentMutation.mutate(data))}
          className="pt-4 space-y-2"
        >
          <Textarea
            placeholder="Add a comment..."
            {...register("message")}
            className={
              errors.message
                ? "border-destructive focus-visible:ring-destructive"
                : ""
            }
          />
          {errors.message && (
            <p className="text-destructive text-xs font-medium">
              {errors.message.message}
            </p>
          )}
          <Button type="submit" disabled={commentMutation.isPending}>
            {commentMutation.isPending ? "Posting..." : "Post Comment"}
          </Button>
        </form>
      </div>
    </div>
  );
}

function TicketDetailSkeleton() {
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <Skeleton className="h-10 w-1/2" />
      <Card>
        <CardContent className="p-6 space-y-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </CardContent>
      </Card>
      <div className="space-y-4">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-20 w-full" />
      </div>
    </div>
  );
}
