import { useState } from "react";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  isToday,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import EventDetailsDialog from "@/components/events/EventDetailsDialog";

export default function MiniCalendar({ events = [] }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [viewingEvent, setViewingEvent] = useState(null);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Get day of week for first day (0 = Sunday)
  const startDay = monthStart.getDay();
  const emptyDays = Array(startDay).fill(null);

  // Get events for each day
  const getEventsForDay = (day) => {
    return events.filter((event) => isSameDay(new Date(event.start_date), day));
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-slate-100">
          {format(currentMonth, "MMMM yyyy")}
        </h3>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            className="h-8 w-8 p-0 text-slate-400 hover:text-slate-100 hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="h-8 w-8 p-0 text-slate-400 hover:text-slate-100 hover:bg-slate-800"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Day Headers */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
          <div
            key={day}
            className="text-center text-xs font-medium text-slate-500 py-2"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1">
        {emptyDays.map((_, index) => (
          <div key={`empty-${index}`} className="aspect-square" />
        ))}
        {days.map((day) => {
          const dayEvents = getEventsForDay(day);
          const hasEvents = dayEvents.length > 0;

          return (
            <button
              key={day.toISOString()}
              onClick={() => setSelectedDate(day)}
              className={cn(
                "aspect-square flex flex-col items-center justify-center rounded-lg text-sm relative border transition-colors cursor-pointer",
                isToday(day) && "bg-amber-500/20 text-amber-500 font-bold border-transparent hover:border-amber-500",
                !isToday(day) && isSameMonth(day, currentMonth) && "text-slate-300 border-transparent hover:border-amber-500",
                !isSameMonth(day, currentMonth) && "text-slate-600 border-transparent"
              )}
            >
              <span>{format(day, "d")}</span>
              {hasEvents && (
                <div className="absolute bottom-1 flex gap-0.5">
                  {dayEvents.slice(0, 3).map((_, i) => (
                    <div
                      key={i}
                      className="h-1 w-1 rounded-full bg-amber-500"
                    />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Date Events */}
      <div className="mt-4 pt-4 border-t border-slate-800">
        <p className="text-slate-400 text-xs font-medium mb-3">
          {format(selectedDate, "MMMM d, yyyy").toUpperCase()}
        </p>
        {getEventsForDay(selectedDate).length > 0 ? (
          <div className="space-y-2">
            {getEventsForDay(selectedDate).map((event) => (
              <button
                key={event.id}
                onClick={() => {
                  setViewingEvent(event);
                  setDetailsDialogOpen(true);
                }}
                className="flex items-center gap-3 p-2 rounded-lg border border-transparent hover:border-amber-500 hover:bg-slate-800 transition-colors w-full text-left"
              >
                <div className="h-2 w-2 rounded-full bg-amber-500 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-slate-200 text-sm font-medium truncate">
                    {event.title}
                  </p>
                  <p className="text-slate-500 text-xs">
                    {format(new Date(event.start_date), "h:mm a")}
                  </p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-slate-500 text-sm text-center py-4">
            No events scheduled
          </p>
        )}
      </div>

      {/* Event Details Dialog */}
      <EventDetailsDialog
        open={detailsDialogOpen}
        onOpenChange={setDetailsDialogOpen}
        event={viewingEvent}
      />
    </div>
  );
}