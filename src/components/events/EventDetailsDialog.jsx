import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Clock, 
  MapPin, 
  DollarSign, 
  Users, 
  ExternalLink,
  Video,
  Tag,
  Accessibility,
  Repeat
} from "lucide-react";
import { format } from "date-fns";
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

const ACCESSIBILITY_LABELS = {
  wheelchair_accessible: "Wheelchair accessible",
  sensory_friendly: "Sensory-friendly option available",
  childcare_provided: "Childcare provided",
  asl_interpreter: "ASL interpreter available",
  free_admission: "Free admission option",
};

export default function EventDetailsDialog({ open, onOpenChange, event }) {
  if (!event) return null;

  const eventDate = new Date(event.start_date);
  const isPast = eventDate < new Date();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-3xl max-h-[90vh] flex flex-col overflow-hidden [&>button]:text-slate-400 [&>button]:border-transparent [&>button]:hover:text-amber-500 [&>button]:hover:border-amber-500 [&>button]:transition-colors">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className={cn(
            "text-2xl font-bold",
            event.status === 'cancelled' ? "line-through text-slate-500" : "text-slate-100"
          )}>
            {event.title}
          </DialogTitle>
          {event.status === 'cancelled' && (
            <div className="mt-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
              <p className="text-red-400 font-semibold text-center">⚠️ This Event Has Been Canceled</p>
            </div>
          )}
        </DialogHeader>

        <div className="space-y-6 overflow-y-auto flex-1 px-6 py-6">
          {/* Hero Image */}
          {event.images?.[0] && (
            <div className="relative h-64 rounded-lg overflow-hidden">
              <img 
                src={event.images[0]} 
                alt={event.title}
                className="w-full h-full object-cover"
              />
              {event.is_free && (
                <Badge className="absolute top-3 right-3 bg-green-500 text-white">
                  Free
                </Badge>
              )}
            </div>
          )}

          {/* Date & Time */}
          <div className="flex items-start gap-3 p-4 bg-slate-800 rounded-lg">
            <Calendar className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-slate-100">
                {format(eventDate, "EEEE, MMMM d, yyyy")}
              </p>
              {!event.is_all_day && (
                <p className="text-slate-400 text-sm">
                  {format(eventDate, "h:mm a")}
                  {event.duration_minutes && ` • ${event.duration_minutes} minutes`}
                </p>
              )}
              {event.is_all_day && (
                <p className="text-slate-400 text-sm">All day event</p>
              )}
            </div>
          </div>

          {/* Location */}
          <div className="flex items-start gap-3 p-4 bg-slate-800 rounded-lg">
            {event.is_virtual ? (
              <>
                <Video className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-slate-100">Virtual Event</p>
                  {event.virtual_platform && (
                    <p className="text-slate-400 text-sm">{event.virtual_platform}</p>
                  )}
                  {event.virtual_url && (
                    <a 
                      href={event.virtual_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-amber-500 text-sm hover:underline flex items-center gap-1 mt-1"
                    >
                      Join Event <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </>
            ) : event.is_location_tbd ? (
              <>
                <MapPin className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-slate-100">Location TBD</p>
                  <p className="text-slate-400 text-sm">Location to be announced</p>
                </div>
              </>
            ) : (
              <>
                <MapPin className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-slate-100">{event.location}</p>
                  <a 
                    href={`https://maps.google.com/?q=${encodeURIComponent(event.location)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-500 text-sm hover:underline flex items-center gap-1 mt-1"
                  >
                    View on map <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </>
            )}
          </div>

          {/* Description */}
          {event.description && (
            <div>
              <h3 className="text-lg font-semibold text-slate-100 mb-2">About</h3>
              <div 
                className="text-slate-300 prose prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: event.description }}
              />
            </div>
          )}

          {/* Pricing */}
          <div className="flex items-start gap-3 p-4 bg-slate-800 rounded-lg">
            <DollarSign className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium text-slate-100">Pricing</p>
              {event.is_free ? (
                <p className="text-slate-400 text-sm">Free event</p>
              ) : event.pricing_type === "single_price" ? (
                <p className="text-slate-400 text-sm">${event.price}</p>
              ) : event.pricing_type === "multiple_tickets" && event.ticket_types?.length > 0 ? (
                <div className="space-y-1 mt-2">
                  {event.ticket_types.map((ticket, idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="text-slate-400">{ticket.name}</span>
                      <span className="text-slate-300">${ticket.price}</span>
                    </div>
                  ))}
                </div>
              ) : event.is_pay_what_you_wish ? (
                <p className="text-slate-400 text-sm">
                  Pay what you wish {event.min_price && `(min $${event.min_price})`}
                </p>
              ) : null}
            </div>
          </div>

          {/* Event Types */}
          {event.event_types?.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Tag className="h-4 w-4 text-slate-400" />
                <h3 className="text-sm font-semibold text-slate-100">Categories</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {event.event_types.map((type) => (
                  <Badge key={type} variant="outline" className="text-slate-300 border-slate-700">
                    {EVENT_TYPE_LABELS[type] || type}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Networks/Communities */}
          {event.networks?.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-slate-100 mb-2">Communities</h3>
              <div className="flex flex-wrap gap-2">
                {event.networks.map((network) => (
                  <Badge key={network} variant="outline" className="text-slate-300 border-slate-700">
                    {network}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Recurring Info */}
          {event.is_recurring && (
            <div className="flex items-start gap-3 p-4 bg-slate-800 rounded-lg">
              <Repeat className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-slate-100">Recurring Event</p>
                <p className="text-slate-400 text-sm">
                  {event.recurring_pattern === "weekly" && "Repeats weekly"}
                  {event.recurring_pattern === "biweekly" && "Repeats every 2 weeks"}
                  {event.recurring_days?.length > 0 && ` on ${event.recurring_days.join(", ")}`}
                </p>
              </div>
            </div>
          )}

          {/* Accessibility */}
          {event.accessibility_features?.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Accessibility className="h-5 w-5 text-amber-500" />
                <h3 className="text-sm font-semibold text-slate-100">Accessibility & Inclusion</h3>
              </div>
              <div className="space-y-2 pl-7">
                {event.accessibility_features.map((feature) => (
                  <div key={feature} className="flex items-center gap-2">
                    <span className="text-amber-500">✓</span>
                    <span className="text-slate-300 text-sm">
                      {ACCESSIBILITY_LABELS[feature] || feature}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Age & Audience, Capacity, Punch Pass */}
          {(event.age_info || event.capacity || event.punch_pass_eligible) && (
           <div className="space-y-3 p-4 bg-slate-800 rounded-lg">
             {event.age_info && (
               <div>
                 <span className="text-slate-400 text-sm block mb-1">Age & Audience</span>
                 <span className="text-slate-300 text-sm">{event.age_info}</span>
               </div>
             )}
             {event.capacity && (
               <div>
                 <span className="text-slate-400 text-sm block mb-1">Capacity</span>
                 <span className="text-slate-300 text-sm">{event.capacity} people</span>
               </div>
             )}
             {event.punch_pass_eligible && (
               <div className="flex items-center gap-2">
                 <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30">
                   Punch Pass Eligible
                 </Badge>
               </div>
             )}
           </div>
          )}

          {/* Additional Settings */}
          {event.accepts_rsvps || event.additional_notes ? (
            <div className="space-y-4">
              {event.accepts_rsvps && (
                <div className="flex items-center gap-2 p-4 bg-slate-800 rounded-lg">
                  <span className="text-amber-500">✓</span>
                  <span className="text-slate-300 text-sm">Accept RSVPs for this event</span>
                </div>
              )}
              {event.additional_notes && (
                <div className="p-4 bg-slate-800 rounded-lg">
                  <p className="text-slate-400 text-sm block mb-2">Additional Notes</p>
                  <p className="text-slate-300 text-sm">{event.additional_notes}</p>
                </div>
              )}
            </div>
          ) : null}

          {/* RSVPs */}
          {event.rsvp_count > 0 && (
            <div className="flex items-center gap-2 p-4 bg-slate-800 rounded-lg">
              <Users className="h-5 w-5 text-amber-500" />
              <span className="text-slate-300">
                {event.rsvp_count} {event.rsvp_count === 1 ? "person has" : "people have"} RSVP'd
              </span>
            </div>
          )}

          {/* Local Lane Link */}
          {event.local_lane_url && (
            <Button
              asChild
              className="w-full bg-amber-500 hover:bg-amber-400 text-black font-bold"
            >
              <a href={event.local_lane_url} target="_blank" rel="noopener noreferrer">
                View on Local Lane <ExternalLink className="h-4 w-4 ml-2" />
              </a>
            </Button>
          )}

          {/* Past Event Notice */}
          {isPast && (
            <div className="text-center p-3 bg-slate-800 rounded-lg">
              <p className="text-slate-400 text-sm">This event has ended</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}