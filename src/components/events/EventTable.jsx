import { format } from "date-fns";
import { Edit, Trash2, ExternalLink, MoreHorizontal, Eye, XCircle, Copy, MapPin, Calendar as CalendarIcon, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import SyncStatusBadge from "@/components/ui/SyncStatusBadge";
import { cn } from "@/lib/utils";

export default function EventTable({
  events,
  onEdit,
  onDelete,
  onCancel,
  onDuplicate,
  onRetrySync,
  retryingIds = [],
}) {
  if (events.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 sm:p-12 text-center">
        <p className="text-slate-400 text-base sm:text-lg">No events found</p>
        <p className="text-slate-500 text-xs sm:text-sm mt-2">Create your first event to get started</p>
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table View - hidden on mobile */}
      <div className="hidden md:block bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="border-slate-800 hover:bg-transparent">
              <TableHead className="text-slate-400 font-medium">Event</TableHead>
              <TableHead className="text-slate-400 font-medium">Date & Time</TableHead>
              <TableHead className="text-slate-400 font-medium">Location</TableHead>
              <TableHead className="text-slate-400 font-medium">RSVPs</TableHead>
              <TableHead className="text-slate-400 font-medium">Sync Status</TableHead>
              <TableHead className="text-slate-400 font-medium text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.map((event) => {
              const eventDate = new Date(event.start_date);
              const isPast = eventDate < new Date();

              return (
                <TableRow
                  key={event.id}
                  className={cn(
                    "border-slate-800 hover:bg-slate-800/50 transition-colors",
                    isPast && "opacity-60"
                  )}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      {event.images?.[0] ? (
                        <img
                          src={event.images[0]}
                          alt=""
                          className="h-10 w-10 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-slate-800 flex items-center justify-center">
                          <span className="text-slate-500 text-xs">📅</span>
                        </div>
                      )}
                      <div>
                       <p className={cn(
                         "text-slate-100 font-medium line-clamp-1",
                         event.status === 'cancelled' && "line-through text-slate-500"
                       )}>
                         {event.title}
                       </p>
                       {event.status === 'cancelled' ? (
                         <p className="text-red-400 text-xs font-medium">Event Canceled</p>
                       ) : (
                         <p className="text-slate-500 text-xs">
                           {event.is_free ? "Free" : `$${event.price}`}
                         </p>
                       )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-300">
                    {format(eventDate, "MMM d, yyyy")}
                    <br />
                    <span className="text-slate-500 text-sm">
                      {format(eventDate, "h:mm a")}
                    </span>
                  </TableCell>
                  <TableCell className="text-slate-300 max-w-[200px]">
                    <span className="line-clamp-1">{event.location}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-slate-300 font-medium">
                      {event.rsvp_count || 0}
                    </span>
                  </TableCell>
                  <TableCell>
                    <SyncStatusBadge
                      status={event.sync_status}
                      error={event.sync_error}
                      onRetry={() => onRetrySync(event.id)}
                      isRetrying={retryingIds.includes(event.id)}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="bg-slate-900 border-slate-800"
                      >
                        <DropdownMenuItem
                          onClick={() => onEdit(event)}
                          className="text-slate-300 focus:bg-slate-800 focus:text-slate-100 cursor-pointer"
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDuplicate(event)}
                          className="text-slate-300 focus:bg-slate-800 focus:text-slate-100 cursor-pointer"
                        >
                          <Copy className="h-4 w-4 mr-2" />
                          Duplicate
                        </DropdownMenuItem>
                        {event.local_lane_url && (
                          <DropdownMenuItem
                            onClick={() => window.open(event.local_lane_url, "_blank")}
                            className="text-slate-300 focus:bg-slate-800 focus:text-slate-100 cursor-pointer"
                          >
                            <ExternalLink className="h-4 w-4 mr-2" />
                            View on Local Lane
                          </DropdownMenuItem>
                        )}
                        {event.status !== 'cancelled' && (
                          <DropdownMenuItem
                            onClick={() => onCancel(event)}
                            className="text-orange-400 focus:bg-orange-500/20 focus:text-orange-400 cursor-pointer"
                          >
                            <XCircle className="h-4 w-4 mr-2" />
                            Cancel Event
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          onClick={() => onDelete(event)}
                          className="text-red-400 focus:bg-red-500/20 focus:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Card View - visible on mobile only */}
      <div className="md:hidden space-y-3">
        {events.map((event) => {
          const eventDate = new Date(event.start_date);
          const isPast = eventDate < new Date();

          return (
            <div
              key={event.id}
              className={cn(
                "bg-slate-900 border border-slate-800 rounded-xl p-3 transition-all hover:border-slate-700",
                isPast && "opacity-60"
              )}
            >
              <div className="flex gap-3">
                {/* Event Image */}
                <div className="flex-shrink-0">
                  {event.images?.[0] ? (
                    <img
                      src={event.images[0]}
                      alt=""
                      className="h-16 w-16 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="h-16 w-16 rounded-lg bg-slate-800 flex items-center justify-center">
                      <span className="text-slate-500 text-lg">📅</span>
                    </div>
                  )}
                </div>

                {/* Event Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex-1 min-w-0">
                      <h3 className={cn(
                        "text-sm font-semibold text-slate-100 line-clamp-2",
                        event.status === 'cancelled' && "line-through text-slate-500"
                      )}>
                        {event.title}
                      </h3>
                      {event.status === 'cancelled' ? (
                        <p className="text-red-400 text-xs font-medium mt-0.5">Event Canceled</p>
                      ) : (
                        <p className="text-slate-500 text-xs mt-0.5">
                          {event.is_free ? "Free" : `$${event.price}`}
                        </p>
                      )}
                    </div>
                    
                    {/* Actions Menu */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-slate-400 hover:text-slate-100 hover:bg-slate-800 flex-shrink-0"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="bg-slate-900 border-slate-800"
                      >
                        <DropdownMenuItem
                          onClick={() => onEdit(event)}
                          className="text-slate-300 focus:bg-slate-800 focus:text-slate-100 cursor-pointer"
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => onDuplicate(event)}
                          className="text-slate-300 focus:bg-slate-800 focus:text-slate-100 cursor-pointer"
                        >
                          <Copy className="h-4 w-4 mr-2" />
                          Duplicate
                        </DropdownMenuItem>
                        {event.local_lane_url && (
                          <DropdownMenuItem
                            onClick={() => window.open(event.local_lane_url, "_blank")}
                            className="text-slate-300 focus:bg-slate-800 focus:text-slate-100 cursor-pointer"
                          >
                            <ExternalLink className="h-4 w-4 mr-2" />
                            View on Local Lane
                          </DropdownMenuItem>
                        )}
                        {event.status !== 'cancelled' && (
                          <DropdownMenuItem
                            onClick={() => onCancel(event)}
                            className="text-orange-400 focus:bg-orange-500/20 focus:text-orange-400 cursor-pointer"
                          >
                            <XCircle className="h-4 w-4 mr-2" />
                            Cancel Event
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          onClick={() => onDelete(event)}
                          className="text-red-400 focus:bg-red-500/20 focus:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {/* Event Details */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <CalendarIcon className="h-3 w-3 flex-shrink-0" />
                      <span>{format(eventDate, "MMM d, yyyy")} at {format(eventDate, "h:mm a")}</span>
                    </div>
                    
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <MapPin className="h-3 w-3 flex-shrink-0" />
                      <span className="truncate">{event.location || "TBD"}</span>
                    </div>

                    <div className="flex items-center justify-between gap-2 mt-2">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <Users className="h-3 w-3 flex-shrink-0" />
                        <span>{event.rsvp_count || 0} RSVPs</span>
                      </div>
                      
                      <SyncStatusBadge
                        status={event.sync_status}
                        error={event.sync_error}
                        onRetry={() => onRetrySync(event.id)}
                        isRetrying={retryingIds.includes(event.id)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}