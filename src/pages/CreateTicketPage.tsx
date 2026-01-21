import { useForm, useWatch } from "react-hook-form"; // Added useWatch
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import { ticketDraftSignal, showToast } from "@/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { type Priority, type Ticket } from "@/api/types";
import { useEffect, useRef } from "react";

const ticketSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters").max(100),
  description: z.string().min(10, "Description must be at least 10 characters"),
  priority: z.union([z.literal(0), z.literal(1), z.literal(2)]),
});

type TicketFormValues = z.infer<typeof ticketSchema>;

export default function CreateTicketPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isSubmitted = useRef(false);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    control,
    formState: { errors },
  } = useForm<TicketFormValues>({
    resolver: zodResolver(ticketSchema),
    defaultValues: ticketDraftSignal.value as TicketFormValues,
  });

  const priorityValue = useWatch({
    // Watching priority field
    control,
    name: "priority",
  });

  useEffect(() => {
    return () => {
      if (!isSubmitted.current) {
        ticketDraftSignal.value = getValues(); // Save draft on unmount
      }
    };
  }, [getValues]);

  const mutation = useMutation({
    mutationFn: (newTicket: TicketFormValues) =>
      api.post<Ticket>("/tickets", newTicket),
    onSuccess: (response) => {
      isSubmitted.current = true;
      queryClient.invalidateQueries({ queryKey: ["tickets"] }); // Invalidate tickets list
      showToast("Ticket created successfully!");
      ticketDraftSignal.value = { title: "", description: "", priority: 1 };
      navigate(`/tickets/${response.data.id}`);
    },
    onError: () => showToast("Failed to create ticket", "error"),
  });

  const handleFormChange = () => {
    ticketDraftSignal.value = getValues();
  };

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold">Create New Ticket</h1>
      <form
        onChange={handleFormChange}
        onSubmit={handleSubmit((data) => mutation.mutate(data))}
        className="space-y-4"
      >
        <div className="space-y-2">
          <label className="text-sm font-medium">Title</label>
          <Input
            {...register("title")}
            placeholder="Brief summary of the issue"
          />
          {errors.title && (
            <p className="text-destructive text-xs">{errors.title.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Priority</label>
          <Select
            value={priorityValue?.toString()}
            onValueChange={(v) => {
              setValue("priority", parseInt(v) as Priority, {
                shouldValidate: true,
              });
              handleFormChange();
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">Low</SelectItem>
              <SelectItem value="1">Medium</SelectItem>
              <SelectItem value="2">High</SelectItem>
            </SelectContent>
          </Select>
          {errors.priority && (
            <p className="text-destructive text-xs">
              {errors.priority.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Description</label>
          <textarea
            {...register("description")}
            className="w-full min-h-[150px] rounded-md border p-3 text-sm focus:ring-2 focus:ring-ring outline-none"
            placeholder="Detailed description..."
          />
          {errors.description && (
            <p className="text-destructive text-xs">
              {errors.description.message}
            </p>
          )}
        </div>

        <div className="flex gap-4 pt-4">
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>
            Cancel
          </Button>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Saving..." : "Create Ticket"}
          </Button>
        </div>
      </form>
    </div>
  );
}
