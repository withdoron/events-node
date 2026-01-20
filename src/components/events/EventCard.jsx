import { Calendar, MapPin, Users, DollarSign } from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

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

export default function EventCard({ event, onClick, showRsvp = false }) {
  const heroImage = event.images?.[0];
  const eventDate = new Date(event.start_date);

  return (
    <div
      onClick={onClick}
      className={cn(
        "bg-slate-900 border border-slate-800 rounded-xl overflow-hidden transition-all duration-200",
        "hover:shadow-lg hover:border-slate-700 hover:scale-[1.02]",
        onClick && "cursor-pointer"
      )}
    >
      {/* Image */}
      <div className="relative h-48 bg-slate-800">
        {heroImage ? (
          <img
            src={heroImage}
            alt={event.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Calendar className="h-12 w-12 text-slate-600" />
          </div>
        )}
        {/* Price Badge */}
        <div className="absolute top-3 right-3 flex flex-col gap-2">
          {event.punch_pass_eligible && (
            <div className="bg-amber-500 text-black px-3 py-1 rounded-full text-xs font-bold shadow-lg">
              {event.punch_cost || 1} {event.punch_cost === 1 ? 'Punch' : 'Punches'}
            </div>
          )}
          {!event.is_free && event.price && (
            <div className="bg-amber-500 text-black px-3 py-1 rounded-full text-sm font-bold shadow-lg">
              ${event.price.toFixed(2)}
            </div>
          )}
          {event.is_free && !event.punch_pass_eligible && (
            <div className="bg-green-500 text-black px-3 py-1 rounded-full text-sm font-bold shadow-lg">
              Free
            </div>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        <div className="mb-3">
          <h3 className={cn(
            "text-lg font-bold line-clamp-2",
            event.status === 'cancelled' ? "line-through text-slate-500" : "text-slate-100"
          )}>
            {event.title}
          </h3>
          {event.status === 'cancelled' && (
            <div className="mt-2">
              <span className="text-red-400 text-sm font-semibold">Event Canceled</span>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <Calendar className="h-4 w-4 flex-shrink-0" />
            <span>{format(eventDate, "EEE, MMM d · h:mm a")}</span>
          </div>

          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <MapPin className="h-4 w-4 flex-shrink-0" />
            <span className="line-clamp-1">{event.location}</span>
          </div>

          {showRsvp && event.rsvp_count > 0 && (
            <div className="flex items-center gap-2 text-slate-400 text-sm">
              <Users className="h-4 w-4 flex-shrink-0" />
              <span>{event.rsvp_count} RSVPs</span>
            </div>
          )}
        </div>

        {/* Event Types */}
        {event.event_types && event.event_types.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {event.event_types.slice(0, 2).map((type) => (
              <Badge
                key={type}
                variant="secondary"
                className="bg-slate-800 text-slate-300 border-slate-700 text-xs"
              >
                {EVENT_TYPE_LABELS[type] || type}
              </Badge>
            ))}
            {event.event_types.length > 2 && (
              <Badge
                variant="secondary"
                className="bg-slate-800 text-slate-400 border-slate-700 text-xs"
              >
                +{event.event_types.length - 2}
              </Badge>
            )}
          </div>
        )}
      </div>
    </div>
  );
}