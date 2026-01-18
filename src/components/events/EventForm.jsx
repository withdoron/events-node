import { useState, useEffect } from "react";
import { format } from "date-fns";
import { X, Loader2, CalendarIcon, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import ImageUploader from "./ImageUploader";
import { cn } from "@/lib/utils";

const EVENT_TYPES = [
  { value: "markets_fairs", label: "Markets & Fairs" },
  { value: "live_music", label: "Live Music" },
  { value: "food_drink", label: "Food & Drink" },
  { value: "workshops_classes", label: "Workshops & Classes" },
  { value: "sports_active", label: "Sports & Active" },
  { value: "art_culture", label: "Art & Culture" },
  { value: "meetings_gatherings", label: "Meetings & Gatherings" },
  { value: "other", label: "Other" },
];

const NETWORKS = [
  "Homeschool Community",
  "Recess",
  "Creative Alliance",
  "Local Parents Network",
  "Arts Council",
  "Fitness Coalition",
];

export default function EventForm({
  open,
  onOpenChange,
  event,
  onSubmit,
  isSubmitting,
  organizationTier = "basic",
}) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    start_date: null,
    start_time: "10:00",
    end_date: null,
    end_time: "",
    location: "",
    images: [],
    is_free: true,
    price: "",
    event_types: [],
    networks: [],
    age_info: "",
    capacity: "",
    additional_notes: "",
    punch_pass_eligible: false,
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (event) {
      const startDate = event.start_date ? new Date(event.start_date) : null;
      const endDate = event.end_date ? new Date(event.end_date) : null;

      setFormData({
        title: event.title || "",
        description: event.description || "",
        start_date: startDate,
        start_time: startDate ? format(startDate, "HH:mm") : "10:00",
        end_date: endDate,
        end_time: endDate ? format(endDate, "HH:mm") : "",
        location: event.location || "",
        images: event.images || [],
        is_free: event.is_free ?? true,
        price: event.price || "",
        event_types: event.event_types || [],
        networks: event.networks || [],
        age_info: event.age_info || "",
        capacity: event.capacity || "",
        additional_notes: event.additional_notes || "",
        punch_pass_eligible: event.punch_pass_eligible || false,
      });
    } else {
      setFormData({
        title: "",
        description: "",
        start_date: null,
        start_time: "10:00",
        end_date: null,
        end_time: "",
        location: "",
        images: [],
        is_free: true,
        price: "",
        event_types: [],
        networks: [],
        age_info: "",
        capacity: "",
        additional_notes: "",
        punch_pass_eligible: false,
      });
    }
    setErrors({});
  }, [event, open]);

  const validate = () => {
    const newErrors = {};
    if (!formData.title.trim()) newErrors.title = "Title is required";
    if (!formData.start_date) newErrors.start_date = "Start date is required";
    if (!formData.location.trim()) newErrors.location = "Location is required";
    if (!formData.description.trim())
      newErrors.description = "Description is required";
    if (formData.event_types.length === 0)
      newErrors.event_types = "Select at least one event type";
    if (!formData.is_free && (!formData.price || parseFloat(formData.price) <= 0))
      newErrors.price = "Please enter a valid price";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    // Combine date and time
    let startDateTime = formData.start_date;
    if (formData.start_date && formData.start_time) {
      const [hours, minutes] = formData.start_time.split(":");
      startDateTime = new Date(formData.start_date);
      startDateTime.setHours(parseInt(hours), parseInt(minutes));
    }

    let endDateTime = null;
    if (formData.end_date && formData.end_time) {
      const [hours, minutes] = formData.end_time.split(":");
      endDateTime = new Date(formData.end_date);
      endDateTime.setHours(parseInt(hours), parseInt(minutes));
    }

    const submitData = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      start_date: startDateTime?.toISOString(),
      end_date: endDateTime?.toISOString() || null,
      location: formData.location.trim(),
      images: formData.images,
      is_free: formData.is_free,
      price: formData.is_free ? null : parseFloat(formData.price),
      event_types: formData.event_types,
      networks: formData.networks,
      age_info: formData.age_info.trim() || null,
      capacity: formData.capacity ? parseInt(formData.capacity) : null,
      additional_notes: formData.additional_notes.trim() || null,
      punch_pass_eligible:
        organizationTier === "tier2" ? formData.punch_pass_eligible : false,
    };

    onSubmit(submitData);
  };

  const toggleEventType = (type) => {
    setFormData((prev) => ({
      ...prev,
      event_types: prev.event_types.includes(type)
        ? prev.event_types.filter((t) => t !== type)
        : [...prev.event_types, type],
    }));
  };

  const toggleNetwork = (network) => {
    setFormData((prev) => ({
      ...prev,
      networks: prev.networks.includes(network)
        ? prev.networks.filter((n) => n !== network)
        : [...prev.networks, network],
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-slate-100">
            {event ? "Edit Event" : "Create New Event"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Title */}
          <div className="space-y-2">
            <Label className="text-slate-200">
              Event Title <span className="text-red-400">*</span>
            </Label>
            <Input
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              placeholder="e.g., Summer Art Workshop"
              className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-amber-500"
            />
            {errors.title && (
              <p className="text-red-400 text-sm">{errors.title}</p>
            )}
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-slate-200">
                Start Date <span className="text-red-400">*</span>
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left bg-slate-800 border-slate-700 hover:bg-slate-700 hover:border-slate-600",
                      !formData.start_date && "text-slate-500"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.start_date
                      ? format(formData.start_date, "PPP")
                      : "Select date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-slate-900 border-slate-700">
                  <Calendar
                    mode="single"
                    selected={formData.start_date}
                    onSelect={(date) =>
                      setFormData({ ...formData, start_date: date })
                    }
                    initialFocus
                    className="bg-slate-900"
                  />
                </PopoverContent>
              </Popover>
              {errors.start_date && (
                <p className="text-red-400 text-sm">{errors.start_date}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label className="text-slate-200">Start Time</Label>
              <Input
                type="time"
                value={formData.start_time}
                onChange={(e) =>
                  setFormData({ ...formData, start_time: e.target.value })
                }
                className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500"
              />
            </div>
          </div>

          {/* End Date & Time (Optional) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-slate-200">End Date (Optional)</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left bg-slate-800 border-slate-700 hover:bg-slate-700 hover:border-slate-600",
                      !formData.end_date && "text-slate-500"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.end_date
                      ? format(formData.end_date, "PPP")
                      : "Select date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-slate-900 border-slate-700">
                  <Calendar
                    mode="single"
                    selected={formData.end_date}
                    onSelect={(date) =>
                      setFormData({ ...formData, end_date: date })
                    }
                    initialFocus
                    className="bg-slate-900"
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-200">End Time (Optional)</Label>
              <Input
                type="time"
                value={formData.end_time}
                onChange={(e) =>
                  setFormData({ ...formData, end_time: e.target.value })
                }
                className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500"
              />
            </div>
          </div>

          {/* Location */}
          <div className="space-y-2">
            <Label className="text-slate-200">
              Location <span className="text-red-400">*</span>
            </Label>
            <Input
              value={formData.location}
              onChange={(e) =>
                setFormData({ ...formData, location: e.target.value })
              }
              placeholder="e.g., 123 Main St, Austin, TX"
              className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-amber-500"
            />
            {errors.location && (
              <p className="text-red-400 text-sm">{errors.location}</p>
            )}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label className="text-slate-200">
              Description <span className="text-red-400">*</span>
            </Label>
            <Textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Describe your event..."
              rows={5}
              className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-amber-500 resize-none"
            />
            {errors.description && (
              <p className="text-red-400 text-sm">{errors.description}</p>
            )}
          </div>

          {/* Images */}
          <div className="space-y-2">
            <Label className="text-slate-200">Event Images</Label>
            <ImageUploader
              images={formData.images}
              onChange={(images) => setFormData({ ...formData, images })}
              maxImages={3}
            />
          </div>

          {/* Pricing */}
          <div className="space-y-4 p-4 bg-slate-800/50 rounded-xl">
            <div className="flex items-center justify-between">
              <div>
                <Label className="text-slate-200">Event Pricing</Label>
                <p className="text-slate-400 text-sm mt-1">
                  Is this event free or paid?
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "text-sm",
                    formData.is_free ? "text-green-400" : "text-slate-500"
                  )}
                >
                  Free
                </span>
                <Switch
                  checked={!formData.is_free}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, is_free: !checked })
                  }
                />
                <span
                  className={cn(
                    "text-sm",
                    !formData.is_free ? "text-amber-500" : "text-slate-500"
                  )}
                >
                  Paid
                </span>
              </div>
            </div>

            {!formData.is_free && (
              <div className="space-y-2">
                <Label className="text-slate-200">
                  Price <span className="text-red-400">*</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    $
                  </span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({ ...formData, price: e.target.value })
                    }
                    placeholder="0.00"
                    className="bg-slate-800 border-slate-700 text-slate-100 pl-8 focus:border-amber-500"
                  />
                </div>
                {errors.price && (
                  <p className="text-red-400 text-sm">{errors.price}</p>
                )}
              </div>
            )}
          </div>

          {/* Event Types */}
          <div className="space-y-3">
            <Label className="text-slate-200">
              Event Type <span className="text-red-400">*</span>
            </Label>
            <div className="flex flex-wrap gap-2">
              {EVENT_TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => toggleEventType(type.value)}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                    formData.event_types.includes(type.value)
                      ? "bg-amber-500 text-black"
                      : "bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-500"
                  )}
                >
                  {type.label}
                </button>
              ))}
            </div>
            {errors.event_types && (
              <p className="text-red-400 text-sm">{errors.event_types}</p>
            )}
          </div>

          {/* Networks */}
          <div className="space-y-3">
            <Label className="text-slate-200">Networks/Communities (Optional)</Label>
            <div className="flex flex-wrap gap-2">
              {NETWORKS.map((network) => (
                <button
                  key={network}
                  type="button"
                  onClick={() => toggleNetwork(network)}
                  className={cn(
                    "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                    formData.networks.includes(network)
                      ? "bg-amber-500/20 text-amber-500 border border-amber-500"
                      : "bg-slate-800 text-slate-400 border border-slate-700 hover:border-slate-600"
                  )}
                >
                  {network}
                </button>
              ))}
            </div>
          </div>

          {/* Additional Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-slate-200">Age/Audience Info (Optional)</Label>
              <Input
                value={formData.age_info}
                onChange={(e) =>
                  setFormData({ ...formData, age_info: e.target.value })
                }
                placeholder="e.g., Ages 5-12, Adults only"
                className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-amber-500"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-200">Capacity (Optional)</Label>
              <Input
                type="number"
                min="1"
                value={formData.capacity}
                onChange={(e) =>
                  setFormData({ ...formData, capacity: e.target.value })
                }
                placeholder="e.g., 50"
                className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-amber-500"
              />
            </div>
          </div>

          {/* Additional Notes */}
          <div className="space-y-2">
            <Label className="text-slate-200">Additional Notes (Optional)</Label>
            <Textarea
              value={formData.additional_notes}
              onChange={(e) =>
                setFormData({ ...formData, additional_notes: e.target.value })
              }
              placeholder="Any additional information..."
              rows={3}
              className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-amber-500 resize-none"
            />
          </div>

          {/* Punch Pass (Tier 2 Only) */}
          {organizationTier === "tier2" && (
            <div className="flex items-center gap-3 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl">
              <Checkbox
                id="punch_pass"
                checked={formData.punch_pass_eligible}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, punch_pass_eligible: checked })
                }
              />
              <div>
                <Label
                  htmlFor="punch_pass"
                  className="text-amber-500 font-medium cursor-pointer"
                >
                  Punch Pass Eligible
                </Label>
                <p className="text-slate-400 text-sm">
                  This event accepts Punch Pass payments
                </p>
              </div>
            </div>
          )}

          {/* Submit Buttons */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="border-slate-600 text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="bg-amber-500 hover:bg-amber-400 text-black font-bold px-8"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {event ? "Updating..." : "Creating..."}
                </>
              ) : event ? (
                "Update Event"
              ) : (
                "Create Event"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}