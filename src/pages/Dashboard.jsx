import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useOrganizationTier } from "../components/hooks/useOrganizationTier";
import { createPageUrl } from "@/utils";
import { Link } from "react-router-dom";
import { Plus, Calendar, Users, TrendingUp, AlertCircle, RefreshCw, Search, Filter, DollarSign, Eye, ArrowUpRight, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { format, startOfMonth, endOfMonth, isAfter, isBefore, addWeeks, addDays } from "date-fns";

import StatsCard from "@/components/ui/StatsCard";
import MiniCalendar from "@/components/events/MiniCalendar";
import EventTable from "@/components/events/EventTable";
import EventFormV2 from "@/components/events/EventFormV2";
import DeleteEventDialog from "@/components/events/DeleteEventDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Dashboard() {
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [eventToCancel, setEventToCancel] = useState(null);
  const [duplicateAlertOpen, setDuplicateAlertOpen] = useState(false);
  const [eventToDuplicate, setEventToDuplicate] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [retryingIds, setRetryingIds] = useState([]);

  const queryClient = useQueryClient();
  const { tier, hasFeature, organization } = useOrganizationTier();

  // Generate recurring event instances
  const generateRecurringEvents = async (eventData) => {
    const events = [];
    const startDate = new Date(eventData.start_date);
    const endDate = eventData.recurring_end_date ? new Date(eventData.recurring_end_date) : addWeeks(startDate, 12);
    const dayMap = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 0 };
    const seriesId = `series_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Get numeric days from selected days
    const selectedDays = eventData.recurring_days.map(d => dayMap[d]).sort((a, b) => a - b);

    // Start from the actual start date's week
    let currentWeekStart = new Date(startDate);
    currentWeekStart.setDate(currentWeekStart.getDate() - currentWeekStart.getDay());

    while (currentWeekStart <= endDate) {
      for (const dayNum of selectedDays) {
        const eventDate = new Date(currentWeekStart);
        eventDate.setDate(currentWeekStart.getDate() + dayNum);
        
        // Only create if within range
        if (eventDate >= startDate && eventDate <= endDate) {
          // Preserve time from original start_date
          const originalDate = new Date(eventData.start_date);
          eventDate.setHours(originalDate.getHours(), originalDate.getMinutes(), 0, 0);
          
          const endDateTime = eventData.is_all_day 
            ? null 
            : new Date(eventDate.getTime() + eventData.duration_minutes * 60000);

          // Create event instance
          const instance = await base44.entities.Event.create({
            ...eventData,
            start_date: eventDate.toISOString(),
            end_date: endDateTime ? endDateTime.toISOString() : null,
            recurring_series_id: seriesId,
            sync_status: eventData.status === "published" ? "pending" : "not_synced",
          });
          
          events.push(instance);

          // Sync if published
          if (eventData.status === "published") {
            try {
              await base44.functions.invoke('syncEventToLocalLane', {
                eventId: instance.id,
                action: 'create',
              });
            } catch (error) {
              console.error('Sync failed for instance:', error);
            }
          }
        }
      }
      
      // Move to next week (or 2 weeks for biweekly)
      const weeksToAdd = eventData.recurring_pattern === "biweekly" ? 2 : 1;
      currentWeekStart = addWeeks(currentWeekStart, weeksToAdd);
    }

    console.log(`Created ${events.length} recurring event instances`);
    return events[0]; // Return first event for success callback
  };



  // Fetch events
  const { data: events = [], isLoading: eventsLoading } = useQuery({
    queryKey: ["events"],
    queryFn: () => base44.entities.Event.list("-start_date"),
  });

  // Create event mutation
  const createMutation = useMutation({
    mutationFn: async ({ eventData }) => {
      console.log('Creating event with data:', {
        is_recurring: eventData.is_recurring,
        recurring_days: eventData.recurring_days,
        recurring_end_date: eventData.recurring_end_date
      });
      
      // If recurring, generate multiple event instances
      if (eventData.is_recurring && eventData.recurring_days?.length > 0) {
        console.log('Generating recurring events...');
        return generateRecurringEvents(eventData);
      }
      
      console.log('Creating single event...');
      // Single event creation
      const newEvent = await base44.entities.Event.create({
        ...eventData,
        sync_status: eventData.status === "published" ? "pending" : "not_synced",
      });
      
      // Only sync if publishing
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
    onSuccess: (newEvent, variables) => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      setFormOpen(false);
      setEditingEvent(null);
      const isRecurring = variables.eventData.is_recurring;
      toast.success(
        isRecurring 
          ? "Recurring events created!" 
          : newEvent.status === "draft" ? "Draft saved!" : "Event published & syncing!"
      );
    },
    onError: () => {
      toast.error("Failed to create event");
    },
  });

  // Update event mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, eventData }) => {
      const updatedEvent = await base44.entities.Event.update(id, {
        ...eventData,
        sync_status: eventData.status === "published" ? "pending" : "not_synced",
      });
      
      // Only sync if published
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
      toast.success(updatedEvent.status === "draft" ? "Draft updated!" : "Event updated & syncing!");
    },
    onError: () => {
      toast.error("Failed to update event");
    },
  });

  // Delete event mutation
  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      const response = await base44.functions.invoke('deleteEventFromLocalLane', {
        eventId: id,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      setDeleteDialogOpen(false);
      setEventToDelete(null);
      toast.success("Event deleted successfully!");
    },
    onError: (error) => {
      console.error('Delete error:', error);
      setDeleteDialogOpen(false);
      setEventToDelete(null);
      toast.error("Failed to delete event: " + (error.response?.data?.error || error.message));
    },
  });

  // Cancel event mutation
  const cancelMutation = useMutation({
    mutationFn: async (id) => {
      const response = await base44.functions.invoke('cancelEvent', {
        eventId: id,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      setCancelDialogOpen(false);
      setEventToCancel(null);
      toast.success("Event cancelled successfully!");
    },
    onError: (error) => {
      console.error('Cancel error:', error);
      setCancelDialogOpen(false);
      setEventToCancel(null);
      toast.error("Failed to cancel event: " + (error.response?.data?.error || error.message));
    },
  });

  // Duplicate event mutation
  const duplicateMutation = useMutation({
    mutationFn: async (event) => {
      // Create a copy with draft status and no sync data
      const { id, created_date, updated_date, created_by, sync_status, sync_id, last_synced_at, sync_error, local_lane_url, rsvp_count, recurring_series_id, ...eventData } = event;
      
      const duplicatedEvent = await base44.entities.Event.create({
        ...eventData,
        title: `${event.title} (Copy)`,
        status: "draft",
        sync_status: "not_synced",
      });
      
      return duplicatedEvent;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
      setDuplicateAlertOpen(false);
      setEventToDuplicate(null);
      toast.success("Event duplicated as draft!");
    },
    onError: () => {
      toast.error("Failed to duplicate event");
      setDuplicateAlertOpen(false);
      setEventToDuplicate(null);
    },
  });

  // Handle form submit
  const handleFormSubmit = (eventData, asDraft) => {
    if (editingEvent) {
      updateMutation.mutate({ id: editingEvent.id, eventData });
    } else {
      createMutation.mutate({ eventData, asDraft });
    }
  };

  // Handle edit
  const handleEdit = (event) => {
    setEditingEvent(event);
    setFormOpen(true);
  };

  // Handle delete
  const handleDelete = (event) => {
    setEventToDelete(event);
    setDeleteDialogOpen(true);
  };

  // Handle cancel
  const handleCancel = (event) => {
    setEventToCancel(event);
    setCancelDialogOpen(true);
  };

  // Handle duplicate
  const handleDuplicate = (event) => {
    setEventToDuplicate(event);
    setDuplicateAlertOpen(true);
  };

  // Handle retry sync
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

  // Calculate stats
  const now = new Date();
  const upcomingEvents = events.filter((e) => new Date(e.start_date) >= now);
  const thisMonthEvents = events.filter((e) => {
    const eventDate = new Date(e.start_date);
    return eventDate >= startOfMonth(now) && eventDate <= endOfMonth(now);
  });
  const totalRsvps = events.reduce((sum, e) => sum + (e.rsvp_count || 0), 0);
  const failedSyncs = events.filter((e) => e.sync_status === "failed").length;

  // Filter events
  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      !searchTerm ||
      event.title.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (filterStatus === "upcoming") {
      return matchesSearch && new Date(event.start_date) >= now;
    } else if (filterStatus === "past") {
      return matchesSearch && new Date(event.start_date) < now;
    }
    return matchesSearch;
  });

  return (
    <div className="min-h-screen bg-slate-950 p-3 sm:p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 md:space-y-8">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-100">
              Welcome back{organization?.name ? `, ${organization.name}` : ""}
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1 capitalize">
              {tier === 'basic' && 'Basic Plan'}
              {tier === 'community' && '⭐ Community · Punch Pass Enabled'}
              {tier === 'plus' && '✨ Plus · All Features Unlocked'}
              {tier === 'enterprise' && '👑 Enterprise'}
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingEvent(null);
              setFormOpen(true);
            }}
            className="bg-amber-500 hover:bg-amber-400 text-black font-bold py-2.5 sm:py-3 px-4 sm:px-6 w-full sm:w-auto text-sm sm:text-base"
          >
            <Plus className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
            Create New Event
          </Button>
        </div>

        {/* Failed Sync Alert */}
        {failedSyncs > 0 && (
          <div className="flex items-start gap-2 sm:gap-3 p-3 sm:p-4 bg-red-500/10 border border-red-500/30 rounded-xl">
            <AlertCircle className="h-4 w-4 sm:h-5 sm:w-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm sm:text-base text-red-400 font-medium">
                {failedSyncs} event{failedSyncs > 1 ? "s" : ""} failed to sync
              </p>
              <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
                Check the sync status below and retry failed syncs
              </p>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3 md:gap-4">
          <StatsCard
            title="Total Events"
            value={events.length}
            icon={Calendar}
          />
          <StatsCard
            title="Upcoming Events"
            value={upcomingEvents.length}
            icon={TrendingUp}
          />
          <StatsCard
            title="Total RSVPs"
            value={totalRsvps}
            icon={Users}
            trend={totalRsvps > 0 ? "From Local Lane" : undefined}
          />
          <StatsCard
            title="This Month"
            value={thisMonthEvents.length}
            icon={Calendar}
          />
        </div>

        {/* Tier-Specific Widgets */}
        {hasFeature('revenue_dashboard') && (
          <Link to={createPageUrl('RevenueDashboard')} className="block">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6 hover:border-amber-500 transition-colors">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                  <div className="p-2 bg-slate-800 rounded-lg flex-shrink-0">
                    <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-slate-300" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm sm:text-base md:text-lg font-bold text-slate-100">Punch Pass Earnings</h3>
                    <div className="flex items-center gap-3 sm:gap-6 mt-1 flex-wrap">
                      <div>
                        <p className="text-xs text-slate-400">This Month</p>
                        <p className="text-base sm:text-xl font-bold text-amber-500">$1,240</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Your Share (85%)</p>
                        <p className="text-base sm:text-xl font-bold text-slate-100">$1,054</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400">Next Payout</p>
                        <p className="text-xs font-medium text-emerald-500">Jan 24, 2026</p>
                      </div>
                    </div>
                  </div>
                </div>
                <Button className="bg-amber-500 hover:bg-amber-400 text-black text-xs sm:text-sm px-3 sm:px-4">
                  View Revenue
                  <ArrowUpRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            </div>
          </Link>
        )}

        {/* Settings Tile */}
        <Link to={createPageUrl('Settings')} className="block">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6 hover:border-amber-500 transition-colors">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                <div className="p-2 bg-slate-800 rounded-lg flex-shrink-0">
                  <Settings className="h-4 w-4 sm:h-5 sm:w-5 text-slate-300" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base md:text-lg font-bold text-slate-100 truncate">Organization Settings</h3>
                  <p className="text-xs sm:text-sm text-slate-400 hidden sm:block">Manage your profile and preferences</p>
                </div>
              </div>
              <Button className="bg-amber-500 hover:bg-amber-400 text-black text-xs sm:text-sm px-3 sm:px-4">
                View Settings
                <ArrowUpRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
        </Link>

        {hasFeature('analytics') && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6">
              <div className="flex items-center gap-2 mb-3 sm:mb-4">
                <Eye className="h-4 w-4 sm:h-5 sm:w-5 text-purple-500" />
                <h3 className="text-base sm:text-lg font-bold text-slate-100">Event Analytics</h3>
              </div>
              <div className="space-y-2 sm:space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm sm:text-base text-slate-400">Total Views</span>
                  <span className="text-xl sm:text-2xl font-bold text-slate-100">1,247</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm sm:text-base text-slate-400">RSVP Rate</span>
                  <span className="text-base sm:text-lg font-medium text-emerald-500">34.2%</span>
                </div>
              </div>
              <Link to={createPageUrl('Analytics')} className="mt-3 sm:mt-4 block">
                <Button variant="outline" className="w-full border-slate-700 text-slate-300 hover:bg-slate-800 text-sm">
                  View Full Analytics
                </Button>
              </Link>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-6">
              <div className="flex items-center gap-2 mb-3 sm:mb-4">
                <TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />
                <h3 className="text-base sm:text-lg font-bold text-slate-100">Trending Events</h3>
              </div>
              <div className="space-y-1.5 sm:space-y-2">
                <div className="p-2 sm:p-2.5 bg-slate-800/50 rounded-lg">
                  <p className="text-xs sm:text-sm font-medium text-slate-200 truncate">Sunday Market</p>
                  <p className="text-xs text-slate-500">245 views • 42 RSVPs</p>
                </div>
                <div className="p-2 sm:p-2.5 bg-slate-800/50 rounded-lg">
                  <p className="text-xs sm:text-sm font-medium text-slate-200 truncate">Art Workshop</p>
                  <p className="text-xs text-slate-500">189 views • 28 RSVPs</p>
                </div>
                <div className="p-2 sm:p-2.5 bg-slate-800/50 rounded-lg">
                  <p className="text-xs sm:text-sm font-medium text-slate-200 truncate">Yoga in Park</p>
                  <p className="text-xs text-slate-500">156 views • 31 RSVPs</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Events Table */}
          <div className="lg:col-span-2 space-y-3 sm:space-y-4">
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                <Input
                  placeholder="Search events..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-slate-900 border-slate-800 text-slate-100 pl-10 focus:border-amber-500"
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-full sm:w-40 bg-slate-900 border-slate-800 text-slate-300">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-900 border-slate-800">
                  <SelectItem value="all" className="text-slate-300 focus:bg-slate-800">All Events</SelectItem>
                  <SelectItem value="upcoming" className="text-slate-300 focus:bg-slate-800">Upcoming</SelectItem>
                  <SelectItem value="past" className="text-slate-300 focus:bg-slate-800">Past</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Events Table */}
            <EventTable
              events={filteredEvents}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onCancel={handleCancel}
              onDuplicate={handleDuplicate}
              onRetrySync={handleRetrySync}
              retryingIds={retryingIds}
            />
          </div>

          {/* Calendar Sidebar */}
          <div className="space-y-3 sm:space-y-4">
            <MiniCalendar events={events} />

            {/* Sync Status Summary */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5">
              <h3 className="text-base sm:text-lg font-bold text-slate-100 mb-3 sm:mb-4">
                Sync Status
              </h3>
              <div className="space-y-2 sm:space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm sm:text-base text-slate-400">Synced</span>
                  <span className="text-sm sm:text-base text-green-400 font-medium">
                    {events.filter((e) => e.sync_status === "synced").length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm sm:text-base text-slate-400">Pending</span>
                  <span className="text-sm sm:text-base text-amber-400 font-medium">
                    {events.filter((e) => e.sync_status === "pending").length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm sm:text-base text-slate-400">Failed</span>
                  <span className="text-sm sm:text-base text-red-400 font-medium">
                    {events.filter((e) => e.sync_status === "failed").length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Event Form Dialog */}
      <EventFormV2
        open={formOpen}
        onOpenChange={setFormOpen}
        event={editingEvent}
        onSubmit={handleFormSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        organizationTier={tier}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteEventDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        event={eventToDelete}
        onConfirm={() => deleteMutation.mutate(eventToDelete?.id)}
        isDeleting={deleteMutation.isPending}
      />

      {/* Cancel Confirmation Dialog */}
      <DeleteEventDialog
        open={cancelDialogOpen}
        onOpenChange={setCancelDialogOpen}
        event={eventToCancel}
        onConfirm={() => cancelMutation.mutate(eventToCancel?.id)}
        isDeleting={cancelMutation.isPending}
        title="Cancel Event"
        description="Are you sure you want to cancel this event? Attendees will be notified, punch passes will be refunded, and the event will be marked as cancelled on Local Lane."
        confirmText="Cancel Event"
      />

      {/* Duplicate Confirmation Alert */}
      <AlertDialog open={duplicateAlertOpen} onOpenChange={setDuplicateAlertOpen}>
        <AlertDialogContent className="bg-slate-900 border-slate-800">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-slate-100">Duplicate Event</AlertDialogTitle>
            <AlertDialogDescription className="text-slate-400">
              The duplicated event will be created as a <span className="font-medium text-amber-500">draft</span> and will remain <span className="font-medium text-amber-500">hidden</span> until you publish it. This prevents sync conflicts with Local Lane.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-transparent border-slate-700 text-slate-300 hover:bg-slate-800">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => duplicateMutation.mutate(eventToDuplicate)}
              disabled={duplicateMutation.isPending}
              className="bg-amber-500 hover:bg-amber-400 text-black"
            >
              {duplicateMutation.isPending ? "Duplicating..." : "Duplicate as Draft"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}