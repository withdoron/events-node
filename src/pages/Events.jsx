import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Grid, List, Search, Filter, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";

import EventCard from "@/components/events/EventCard";
import EventTable from "@/components/events/EventTable";
import EventFormV2 from "@/components/events/EventFormV2";
import DeleteEventDialog from "@/components/events/DeleteEventDialog";
import EventDetailsDialog from "@/components/events/EventDetailsDialog";

const EVENT_TYPE_LABELS = {
  markets_fairs: "Markets & Fairs",
  live_music: "Live Music",
  food_drink: "Food & Drink",
  workshops_classes: "Workshops & Classes",
  sports_active: "Sports & Active",
  art_culture: "Art & Culture",
  meetings_gatherings: "Meetings & Gatherings",
  other: "Other",
};

export default function Events() {
  const [viewMode, setViewMode] = useState("grid");
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [viewingEvent, setViewingEvent] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("upcoming");
  const [filterType, setFilterType] = useState("all");
  const [sortBy, setSortBy] = useState("date");
  const [retryingIds, setRetryingIds] = useState([]);

  const queryClient = useQueryClient();

  // Fetch organization
  const { data: organizations = [] } = useQuery({
    queryKey: ["organizations"],
    queryFn: () => base44.entities.Organization.list(),
  });
  const organization = organizations[0];

  // Fetch events
  const { data: events = [], isLoading } = useQuery({
    queryKey: ["events"],
    queryFn: () => base44.entities.Event.list("-start_date"),
  });

  // Create event mutation
  const createMutation = useMutation({
    mutationFn: async ({ eventData }) => {
      const newEvent = await base44.entities.Event.create({
        ...eventData,
        sync_status: eventData.status === "published" ? "pending" : "not_synced",
      });
      
      if (eventData.status === "published") {
        try {
          await base44.functions.invoke('syncEventToLocalLane', {
            eventId: newEvent.id,
            action: 'create',
          });
        } catch (error) {
          console.error('Sync failed:', error);
        }
      }
      
      return newEvent;
    },
    onSuccess: (newEvent) => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      setFormOpen(false);
      toast.success(newEvent.status === "draft" ? "Draft saved!" : "Event published!");
    },
  });

  // Update event mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, eventData }) => {
      const updatedEvent = await base44.entities.Event.update(id, {
        ...eventData,
        sync_status: eventData.status === "published" ? "pending" : "not_synced",
      });
      
      if (eventData.status === "published") {
        try {
          await base44.functions.invoke('syncEventToLocalLane', {
            eventId: id,
            action: 'update',
          });
        } catch (error) {
          console.error('Sync failed:', error);
        }
      }
      
      return updatedEvent;
    },
    onSuccess: (updatedEvent) => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      setFormOpen(false);
      setEditingEvent(null);
      toast.success(updatedEvent.status === "draft" ? "Draft updated!" : "Event updated!");
    },
  });

  // Delete event mutation
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await base44.functions.invoke('deleteEventFromLocalLane', {
        eventId: id,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      setDeleteDialogOpen(false);
      setEventToDelete(null);
      toast.success("Event deleted from Local Lane!");
    },
  });

  const handleFormSubmit = (eventData, asDraft) => {
    if (editingEvent) {
      updateMutation.mutate({ id: editingEvent.id, eventData });
    } else {
      createMutation.mutate({ eventData, asDraft });
    }
  };

  const handleEdit = (event) => {
    setEditingEvent(event);
    setFormOpen(true);
  };

  const handleDelete = (event) => {
    setEventToDelete(event);
    setDeleteDialogOpen(true);
  };

  const handleViewDetails = (event) => {
    console.log('Event object:', event);
    console.log('Accessibility features:', event.accessibility_features);
    console.log('Additional notes:', event.additional_notes);
    setViewingEvent(event);
    setDetailsDialogOpen(true);
  };

  const handleRetrySync = async (eventId) => {
    setRetryingIds((prev) => [...prev, eventId]);
    try {
      await base44.entities.Event.update(eventId, { sync_status: "pending" });
      await base44.functions.invoke('syncEventToLocalLane', {
        eventId: eventId,
        action: 'update',
      });
      queryClient.invalidateQueries({ queryKey: ["events"] });
      toast.success("Event synced successfully!");
      setRetryingIds((prev) => prev.filter((id) => id !== eventId));
    } catch (error) {
      toast.error("Sync failed: " + error.message);
      setRetryingIds((prev) => prev.filter((id) => id !== eventId));
    }
  };

  // Filter and sort events
  const now = new Date();
  let filteredEvents = events.filter((event) => {
    const matchesSearch =
      !searchTerm ||
      event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.location?.toLowerCase().includes(searchTerm.toLowerCase());

    const eventDate = new Date(event.start_date);
    const matchesStatus =
      filterStatus === "all" ||
      (filterStatus === "upcoming" && eventDate >= now) ||
      (filterStatus === "past" && eventDate < now);

    const matchesType =
      filterType === "all" ||
      event.event_types?.includes(filterType);

    return matchesSearch && matchesStatus && matchesType;
  });

  // Sort events
  filteredEvents = [...filteredEvents].sort((a, b) => {
    switch (sortBy) {
      case "date":
        return new Date(a.start_date) - new Date(b.start_date);
      case "date-desc":
        return new Date(b.start_date) - new Date(a.start_date);
      case "title":
        return a.title.localeCompare(b.title);
      case "rsvp":
        return (b.rsvp_count || 0) - (a.rsvp_count || 0);
      default:
        return 0;
    }
  });

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-100">Events</h1>
            <p className="text-slate-400 mt-1">
              Manage all your events in one place
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingEvent(null);
              setFormOpen(true);
            }}
            className="bg-amber-500 hover:bg-amber-400 text-black font-bold py-3 px-6"
          >
            <Plus className="h-5 w-5 mr-2" />
            Create Event
          </Button>
        </div>

        {/* Filters Bar */}
         <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-4">
           {/* Search */}
           <div className="relative">
             <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
             <Input
               placeholder="Search events..."
               value={searchTerm}
               onChange={(e) => setSearchTerm(e.target.value)}
               className="bg-slate-800 border-slate-700 text-slate-100 pl-10 focus:border-amber-500"
             />
           </div>

           {/* Mobile tile filters */}
           <div className="lg:hidden grid grid-cols-2 gap-3">
             {/* Status Tiles */}
             <div className="space-y-2">
               <p className="text-xs text-slate-400 uppercase tracking-wide">Status</p>
               <div className="flex flex-wrap gap-2">
                 {["all", "upcoming", "past"].map((status) => (
                   <button
                     key={status}
                     onClick={() => setFilterStatus(status)}
                     className={`px-3 py-1.5 rounded text-xs font-medium transition-all ${
                       filterStatus === status
                         ? "bg-amber-500 text-black"
                         : "bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-500/50"
                     }`}
                   >
                     {status === "all" ? "All" : status.charAt(0).toUpperCase() + status.slice(1)}
                   </button>
                 ))}
               </div>
             </div>

             {/* Type Tiles */}
             <div className="space-y-2">
               <p className="text-xs text-slate-400 uppercase tracking-wide">Type</p>
               <Select value={filterType} onValueChange={setFilterType}>
                 <SelectTrigger className="bg-slate-800 border-slate-700 text-slate-300 text-xs">
                   <SelectValue placeholder="Event Type" />
                 </SelectTrigger>
                 <SelectContent className="bg-slate-900 border-slate-800">
                   <SelectItem value="all" className="text-slate-300 focus:bg-slate-800">All Types</SelectItem>
                   {Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => (
                     <SelectItem key={value} value={value} className="text-slate-300 focus:bg-slate-800">
                       {label}
                     </SelectItem>
                   ))}
                 </SelectContent>
               </Select>
             </div>
           </div>

           {/* Desktop filters and controls */}
           <div className="hidden lg:flex gap-4">
             {/* Status Filter */}
             <Select value={filterStatus} onValueChange={setFilterStatus}>
               <SelectTrigger className="w-40 bg-slate-800 border-slate-700 text-slate-300">
                 <SelectValue placeholder="Status" />
               </SelectTrigger>
               <SelectContent className="bg-slate-900 border-slate-800">
                 <SelectItem value="all" className="text-slate-300 focus:bg-slate-800">All</SelectItem>
                 <SelectItem value="upcoming" className="text-slate-300 focus:bg-slate-800">Upcoming</SelectItem>
                 <SelectItem value="past" className="text-slate-300 focus:bg-slate-800">Past</SelectItem>
               </SelectContent>
             </Select>

             {/* Type Filter */}
             <Select value={filterType} onValueChange={setFilterType}>
               <SelectTrigger className="w-48 bg-slate-800 border-slate-700 text-slate-300">
                 <SelectValue placeholder="Event Type" />
               </SelectTrigger>
               <SelectContent className="bg-slate-900 border-slate-800">
                 <SelectItem value="all" className="text-slate-300 focus:bg-slate-800">All Types</SelectItem>
                 {Object.entries(EVENT_TYPE_LABELS).map(([value, label]) => (
                   <SelectItem key={value} value={value} className="text-slate-300 focus:bg-slate-800">
                     {label}
                   </SelectItem>
                 ))}
               </SelectContent>
             </Select>

             {/* Sort */}
             <Select value={sortBy} onValueChange={setSortBy}>
               <SelectTrigger className="w-40 bg-slate-800 border-slate-700 text-slate-300">
                 <SlidersHorizontal className="h-4 w-4 mr-2" />
                 <SelectValue placeholder="Sort" />
               </SelectTrigger>
               <SelectContent className="bg-slate-900 border-slate-800">
                 <SelectItem value="date" className="text-slate-300 focus:bg-slate-800">Date (Earliest)</SelectItem>
                 <SelectItem value="date-desc" className="text-slate-300 focus:bg-slate-800">Date (Latest)</SelectItem>
                 <SelectItem value="title" className="text-slate-300 focus:bg-slate-800">Title (A-Z)</SelectItem>
                 <SelectItem value="rsvp" className="text-slate-300 focus:bg-slate-800">Most RSVPs</SelectItem>
               </SelectContent>
             </Select>

             {/* View Mode Toggle */}
             <div className="flex border border-slate-700 rounded-lg overflow-hidden">
               <button
                 onClick={() => setViewMode("grid")}
                 className={`p-2.5 transition-colors ${
                   viewMode === "grid"
                     ? "bg-amber-500 text-black"
                     : "bg-slate-800 text-slate-400 hover:text-slate-200"
                 }`}
               >
                 <Grid className="h-5 w-5" />
               </button>
               <button
                 onClick={() => setViewMode("table")}
                 className={`p-2.5 transition-colors ${
                   viewMode === "table"
                     ? "bg-amber-500 text-black"
                     : "bg-slate-800 text-slate-400 hover:text-slate-200"
                 }`}
               >
                 <List className="h-5 w-5" />
               </button>
             </div>
           </div>
         </div>

        {/* Events Display */}
        {filteredEvents.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
            <div className="max-w-md mx-auto">
              <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <Plus className="h-8 w-8 text-slate-500" />
              </div>
              <h3 className="text-xl font-bold text-slate-100 mb-2">
                {searchTerm || filterType !== "all" || filterStatus !== "all"
                  ? "No events found"
                  : "No events yet"}
              </h3>
              <p className="text-slate-400 mb-6">
                {searchTerm || filterType !== "all" || filterStatus !== "all"
                  ? "Try adjusting your filters"
                  : "Create your first event to get started and sync it to Local Lane."}
              </p>
              {!searchTerm && filterType === "all" && filterStatus === "all" && (
                <Button
                  onClick={() => setFormOpen(true)}
                  className="bg-amber-500 hover:bg-amber-400 text-black font-bold"
                >
                  <Plus className="h-5 w-5 mr-2" />
                  Create Event
                </Button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Mobile/Tablet: Always show cards */}
            <div className="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-6">
              {filteredEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onClick={() => handleViewDetails(event)}
                  showRsvp
                />
              ))}
            </div>

            {/* Desktop: Show cards or table based on viewMode */}
            <div className="hidden lg:block">
              {viewMode === "grid" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onClick={() => handleViewDetails(event)}
                      showRsvp
                    />
                  ))}
                </div>
              ) : (
                <EventTable
                  events={filteredEvents}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onRetrySync={handleRetrySync}
                  retryingIds={retryingIds}
                />
              )}
            </div>
          </>
        )}
      </div>

      {/* Event Form Dialog */}
      <EventFormV2
        open={formOpen}
        onOpenChange={setFormOpen}
        event={editingEvent}
        onSubmit={handleFormSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        organizationTier={organization?.subscription_tier}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteEventDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        event={eventToDelete}
        onConfirm={() => deleteMutation.mutate(eventToDelete?.id)}
        isDeleting={deleteMutation.isPending}
      />

      {/* Event Details Dialog */}
      <EventDetailsDialog
        open={detailsDialogOpen}
        onOpenChange={setDetailsDialogOpen}
        event={viewingEvent}
      />
    </div>
  );
}