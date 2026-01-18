import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Calendar, MapPin, ExternalLink, Mail, Phone, Globe, Instagram, Facebook, ArrowRight, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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

export default function Home() {
  // Fetch organization
  const { data: organizations = [], isLoading: orgLoading } = useQuery({
    queryKey: ["organizations"],
    queryFn: () => base44.entities.Organization.list(),
  });
  const organization = organizations[0];

  // Fetch upcoming events
  const { data: events = [], isLoading: eventsLoading } = useQuery({
    queryKey: ["events-public"],
    queryFn: () => base44.entities.Event.list("start_date"),
  });

  const now = new Date();
  const upcomingEvents = events
    .filter((e) => new Date(e.start_date) >= now && e.status !== "cancelled")
    .slice(0, 6);

  const pastEvents = events
    .filter((e) => new Date(e.start_date) < now)
    .slice(0, 4);

  return (
    <div className="min-h-screen bg-slate-950">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-slate-950 to-slate-950" />
        
        <div className="relative max-w-7xl mx-auto px-4 py-16 md:py-24">
          <div className="flex flex-col md:flex-row items-center gap-8 md:gap-12">
            {/* Logo */}
            <div className="flex-shrink-0">
              {organization?.logo_url ? (
                <img
                  src={organization.logo_url}
                  alt={organization.name}
                  className="w-32 h-32 md:w-40 md:h-40 rounded-2xl object-cover shadow-2xl border-2 border-slate-800"
                />
              ) : (
                <div className="w-32 h-32 md:w-40 md:h-40 rounded-2xl bg-slate-800 flex items-center justify-center border-2 border-slate-700">
                  <Calendar className="h-16 w-16 text-amber-500" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="text-center md:text-left">
              {orgLoading ? (
                <>
                  <Skeleton className="h-10 w-64 mb-4" />
                  <Skeleton className="h-6 w-48" />
                </>
              ) : (
                <>
                  <h1 className="text-4xl md:text-5xl font-bold text-slate-100 mb-4">
                    {organization?.name || "Welcome"}
                  </h1>
                  {organization?.tagline && (
                    <p className="text-xl text-slate-400 mb-6">
                      {organization.tagline}
                    </p>
                  )}
                  <Button
                    variant="outline"
                    className="border-slate-600 text-slate-300 hover:border-amber-500 hover:text-amber-500 hover:bg-slate-800/50"
                    onClick={() => window.open("https://locallane.com", "_blank")}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    View All on Local Lane
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Organization Info */}
      {(organization?.description || organization?.contact_email) && (
        <section className="max-w-7xl mx-auto px-4 py-12">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Description */}
              {organization?.description && (
                <div className="md:col-span-2">
                  <h2 className="text-xl font-bold text-slate-100 mb-4">
                    About Us
                  </h2>
                  <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {organization.description}
                  </p>
                </div>
              )}

              {/* Contact & Social */}
              <div className="space-y-6">
                {/* Contact */}
                {(organization?.contact_email || organization?.contact_phone) && (
                  <div>
                    <h3 className="text-lg font-bold text-slate-100 mb-3">
                      Contact
                    </h3>
                    <div className="space-y-2">
                      {organization.contact_email && (
                        <a
                          href={`mailto:${organization.contact_email}`}
                          className="flex items-center gap-2 text-slate-400 hover:text-amber-500 transition-colors"
                        >
                          <Mail className="h-4 w-4" />
                          <span>{organization.contact_email}</span>
                        </a>
                      )}
                      {organization.contact_phone && (
                        <a
                          href={`tel:${organization.contact_phone}`}
                          className="flex items-center gap-2 text-slate-400 hover:text-amber-500 transition-colors"
                        >
                          <Phone className="h-4 w-4" />
                          <span>{organization.contact_phone}</span>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* Social Links */}
                {(organization?.website_url || organization?.instagram_url || organization?.facebook_url) && (
                  <div>
                    <h3 className="text-lg font-bold text-slate-100 mb-3">
                      Links
                    </h3>
                    <div className="flex flex-wrap gap-3">
                      {organization.website_url && (
                        <a
                          href={organization.website_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2.5 bg-slate-800 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-700 transition-colors"
                        >
                          <Globe className="h-5 w-5" />
                        </a>
                      )}
                      {organization.instagram_url && (
                        <a
                          href={organization.instagram_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2.5 bg-slate-800 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-700 transition-colors"
                        >
                          <Instagram className="h-5 w-5" />
                        </a>
                      )}
                      {organization.facebook_url && (
                        <a
                          href={organization.facebook_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2.5 bg-slate-800 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-slate-700 transition-colors"
                        >
                          <Facebook className="h-5 w-5" />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Upcoming Events */}
      <section className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-100">
              Upcoming Events
            </h2>
            <p className="text-slate-400 mt-1">
              Don't miss out on what's coming up
            </p>
          </div>
          <Button
            variant="ghost"
            className="text-amber-500 hover:text-amber-400 hover:bg-amber-500/10"
            onClick={() => window.open("https://locallane.com", "_blank")}
          >
            View All
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </div>

        {eventsLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                <Skeleton className="h-48 w-full" />
                <div className="p-5 space-y-3">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : upcomingEvents.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
            <Calendar className="h-12 w-12 text-slate-600 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-100 mb-2">
              No Upcoming Events
            </h3>
            <p className="text-slate-400">
              Check back soon for new events!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingEvents.map((event) => (
              <EventPublicCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </section>

      {/* Past Events */}
      {pastEvents.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-12 pb-20">
          <h2 className="text-2xl font-bold text-slate-100 mb-6">
            Past Events
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {pastEvents.map((event) => (
              <div
                key={event.id}
                className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 opacity-70 hover:opacity-100 transition-opacity"
              >
                <p className="text-slate-100 font-medium line-clamp-1">
                  {event.title}
                </p>
                <p className="text-slate-500 text-sm mt-1">
                  {format(new Date(event.start_date), "MMM d, yyyy")}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-slate-500 text-sm">
            Powered by{" "}
            <a
              href="https://locallane.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-500 hover:text-amber-400"
            >
              Local Lane
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

function EventPublicCard({ event }) {
  const eventDate = new Date(event.start_date);
  const heroImage = event.images?.[0];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden hover:border-slate-700 hover:shadow-lg transition-all group">
      {/* Image */}
      <div className="relative h-48 bg-slate-800 overflow-hidden">
        {heroImage ? (
          <img
            src={heroImage}
            alt={event.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Calendar className="h-12 w-12 text-slate-600" />
          </div>
        )}
        <div className="absolute top-3 right-3">
          {event.is_free ? (
            <Badge className="bg-green-500 text-black font-bold">Free</Badge>
          ) : (
            <Badge className="bg-amber-500 text-black font-bold">
              ${event.price}
            </Badge>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="p-5">
        <h3 className="text-lg font-bold text-slate-100 line-clamp-2 mb-3 group-hover:text-amber-500 transition-colors">
          {event.title}
        </h3>

        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <Calendar className="h-4 w-4 flex-shrink-0" />
            <span>{format(eventDate, "EEE, MMM d · h:mm a")}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400 text-sm">
            <MapPin className="h-4 w-4 flex-shrink-0" />
            <span className="line-clamp-1">{event.location}</span>
          </div>
          {event.rsvp_count > 0 && (
            <div className="flex items-center gap-2 text-slate-400 text-sm">
              <Users className="h-4 w-4 flex-shrink-0" />
              <span>{event.rsvp_count} going</span>
            </div>
          )}
        </div>

        {/* Event Types */}
        {event.event_types && event.event_types.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {event.event_types.slice(0, 2).map((type) => (
              <Badge
                key={type}
                variant="secondary"
                className="bg-slate-800 text-slate-400 border-slate-700 text-xs"
              >
                {EVENT_TYPE_LABELS[type] || type}
              </Badge>
            ))}
          </div>
        )}

        {/* CTA */}
        <Button
          variant="outline"
          className="w-full border-slate-700 text-slate-300 hover:border-amber-500 hover:text-amber-500 hover:bg-slate-800/50"
          onClick={() => {
            if (event.local_lane_url) {
              window.open(event.local_lane_url, "_blank");
            }
          }}
        >
          View Details
          <ExternalLink className="h-4 w-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}