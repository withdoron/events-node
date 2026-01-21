import { useState, useEffect, useRef } from "react";
import { format, addMinutes } from "date-fns";
import { useOrganizationTier } from "../hooks/useOrganizationTier";
import { LockedFeature } from "../ui/LockedFeature";
import { 
  X, Loader2, CalendarIcon, Info, Upload, Trash2, GripVertical,
  MapPin, Video, Clock, DollarSign, Users, AlertCircle, Lock, CheckCircle2
} from "lucide-react";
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
import { base44 } from "@/api/base44Client";
import { toast } from "sonner";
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

const DURATION_PRESETS = [
  { label: "30 min", minutes: 30 },
  { label: "1 hr", minutes: 60 },
  { label: "1.5 hrs", minutes: 90 },
  { label: "2 hrs", minutes: 120 },
  { label: "3 hrs", minutes: 180 },
];

const AGE_PRESETS = [
  "All Ages",
  "5-12",
  "13-17",
  "Adults (18+)",
  "Seniors (65+)",
  "Custom",
];

const ACCESSIBILITY_OPTIONS = [
  { value: "wheelchair_accessible", label: "Wheelchair accessible" },
  { value: "sensory_friendly", label: "Sensory-friendly option available" },
  { value: "childcare_provided", label: "Childcare provided" },
  { value: "asl_interpreter", label: "ASL interpreter available" },
  { value: "free_admission", label: "Free admission option" },
];

export default function EventFormV2({
  open,
  onOpenChange,
  event,
  onSubmit,
  isSubmitting,
  organizationTier = "basic",
}) {
  const { tier, hasFeature } = useOrganizationTier();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    start_date: null,
    start_time: "",
    duration_minutes: null,
    is_all_day: false,
    location: "",
    is_virtual: false,
    virtual_url: "",
    virtual_platform: "",
    is_location_tbd: false,
    images: [],
    pricing_type: "",
    price: "",
    ticket_types: [],
    is_pay_what_you_wish: false,
    min_price: "",
    event_types: [],
    networks: [],
    age_info: "",
    age_preset: "",
    capacity: "",
    is_recurring: false,
    recurring_pattern: "weekly",
    recurring_days: [],
    recurring_end_date: null,
    accessibility_features: [],
    accepts_rsvps: false,
    additional_notes: "",
    punch_pass_eligible: false,
    punch_cost: 1,
    status: "draft",
  });

  const [errors, setErrors] = useState({});
  const [showCustomDuration, setShowCustomDuration] = useState(false);
  const [customDuration, setCustomDuration] = useState("");
  const [customAge, setCustomAge] = useState("");
  const [lastSaved, setLastSaved] = useState(null);
  const [durationMode, setDurationMode] = useState(event ? "fixed" : "end_time"); // "fixed" or "end_time"
  const [endTime, setEndTime] = useState("");
  const [endDate, setEndDate] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const autoSaveTimer = useRef(null);
  const formRef = useRef(null);
  const [isNewEvent, setIsNewEvent] = useState(!event);
  const [startDatePopoverOpen, setStartDatePopoverOpen] = useState(false);
  const [endDatePopoverOpen, setEndDatePopoverOpen] = useState(false);
  const [recurringEndDatePopoverOpen, setRecurringEndDatePopoverOpen] = useState(false);

  // Initialize custom states when loading an event
  useEffect(() => {
    if (event) {
      // Set custom duration if not a preset
      const isPreset = DURATION_PRESETS.some(p => p.minutes === event.duration_minutes);
      if (!isPreset) {
        setShowCustomDuration(true);
        setCustomDuration(event.duration_minutes?.toString() || "");
      } else {
        setShowCustomDuration(false);
        setCustomDuration("");
      }
    }
  }, [event]);

  // Auto-save functionality
  useEffect(() => {
    if (!event && formData.title) {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
      autoSaveTimer.current = setTimeout(() => {
        localStorage.setItem("event_draft", JSON.stringify(formData));
        setLastSaved(new Date());
      }, 30000); // 30 seconds
    }
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [formData, event]);

  // Load draft or event data
  useEffect(() => {
    if (event) {
      const startDate = event.start_date ? new Date(event.start_date) : null;
      // Determine age_preset based on age_info
      let agePreset = "Custom";
      if (event.age_info && AGE_PRESETS.includes(event.age_info)) {
        agePreset = event.age_info;
      } else if (event.age_info) {
        setCustomAge(event.age_info);
      }
      // Reset endDate when loading/opening form
      setEndDate(null);
      setEndTime("");
      setDurationMode("fixed");
      setFormData({
        title: event.title || "",
        description: event.description || "",
        start_date: startDate,
        start_time: startDate ? format(startDate, "HH:mm") : "10:00",
        duration_minutes: event.duration_minutes || 60,
        is_all_day: event.is_all_day || false,
        location: event.location || "",
        is_virtual: event.is_virtual || false,
        virtual_url: event.virtual_url || "",
        virtual_platform: event.virtual_platform || "",
        is_location_tbd: event.is_location_tbd || false,
        images: event.images || [],
        pricing_type: event.pricing_type || "free",
        price: event.price || "",
        ticket_types: event.ticket_types || [],
        is_pay_what_you_wish: event.is_pay_what_you_wish || false,
        min_price: event.min_price || "",
        event_types: event.event_types || [],
        networks: event.networks || [],
        age_info: event.age_info || "",
        age_preset: agePreset,
        capacity: event.capacity || "",
        is_recurring: event.is_recurring || false,
        recurring_pattern: event.recurring_pattern || "weekly",
        recurring_days: event.recurring_days || [],
        recurring_end_date: event.recurring_end_date ? new Date(event.recurring_end_date) : null,
        accessibility_features: event.accessibility_features || [],
        accepts_rsvps: event.accepts_rsvps ?? true,
        additional_notes: event.additional_notes || "",
        punch_pass_eligible: event.punch_pass_eligible || false,
        punch_cost: event.punch_cost || 1,
        status: event.status || "draft",
      });
    } else {
      const saved = localStorage.getItem("event_draft");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          setFormData({ ...formData, ...parsed });
          toast.info("Draft restored from last session");
        } catch (e) {
          console.error("Failed to parse draft:", e);
        }
      }
    }
    setErrors({});
    setHasUnsavedChanges(false);
    }, [event, open]);

    // Track unsaved changes
    useEffect(() => {
    if (formData.title || formData.description) {
    setHasUnsavedChanges(true);
    }
    }, [formData]);

    // Prevent navigation with unsaved changes
    useEffect(() => {
    const handleBeforeUnload = (e) => {
    if (hasUnsavedChanges && open) {
      e.preventDefault();
      e.returnValue = '';
    }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [hasUnsavedChanges, open]);

  const validate = (forPublish = false) => {
    const newErrors = {};
    if (!formData.title.trim()) newErrors.title = "Title is required";
    if (!formData.start_date) newErrors.start_date = "Start date is required";
    if (!formData.is_virtual && !formData.is_location_tbd && !formData.location.trim()) {
      newErrors.location = "Location is required";
    }
    if (!formData.description.trim())
      newErrors.description = "Description is required";
    if (formData.event_types.length === 0)
      newErrors.event_types = "Select at least one event type";
    
    if (formData.pricing_type === "single_price" && (!formData.price || parseFloat(formData.price) <= 0)) {
      newErrors.price = "Please enter a valid price";
    }
    if (formData.pricing_type === "multiple_tickets" && formData.ticket_types.length === 0) {
      newErrors.ticket_types = "Add at least one ticket type";
    }
    if (formData.is_virtual && !formData.virtual_url.trim()) {
      newErrors.virtual_url = "Virtual meeting link is required";
    }

    // Punch Pass events cannot be free
    if (formData.punch_pass_eligible && formData.pricing_type === "free") {
      newErrors.pricing_type = "Punch Pass events cannot be free. Please select a pricing option.";
    }

    setErrors(newErrors);
    
    // Scroll to first error
    if (Object.keys(newErrors).length > 0) {
      setTimeout(() => {
        const firstErrorKey = Object.keys(newErrors)[0];
        const errorElement = document.querySelector(`[data-error="${firstErrorKey}"]`);
        if (errorElement) {
          errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    }
    
    return Object.keys(newErrors).length === 0;
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (formData.images.length + files.length > 3) {
      toast.error("Maximum 3 images allowed");
      return;
    }

    for (const file of files) {
      try {
        const result = await base44.integrations.Core.UploadFile({ file });
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, result.file_url]
        }));
      } catch (error) {
        toast.error("Failed to upload image");
      }
    }
  };

  const removeImage = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const addTicketType = () => {
    setFormData(prev => ({
      ...prev,
      ticket_types: [...prev.ticket_types, { name: "", price: "", quantity_limit: null }]
    }));
  };

  const updateTicketType = (index, field, value) => {
    setFormData(prev => ({
      ...prev,
      ticket_types: prev.ticket_types.map((t, i) =>
        i === index ? { ...t, [field]: value } : t
      )
    }));
  };

  const removeTicketType = (index) => {
    setFormData(prev => ({
      ...prev,
      ticket_types: prev.ticket_types.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = (asDraft = false) => {
    if (!validate(!asDraft)) {
      toast.error("Please fix the errors before submitting");
      return;
    }

    let startDateTime = formData.start_date;
    if (formData.start_date && formData.start_time && !formData.is_all_day) {
      const [hours, minutes] = formData.start_time.split(":");
      startDateTime = new Date(formData.start_date);
      startDateTime.setHours(parseInt(hours), parseInt(minutes));
    }

    const endDateTime = formData.is_all_day ? null : 
      addMinutes(startDateTime, formData.duration_minutes);

    const submitData = {
      title: formData.title.trim(),
      description: formData.description.trim(),
      start_date: startDateTime?.toISOString(),
      end_date: endDateTime?.toISOString() || null,
      duration_minutes: formData.duration_minutes,
      is_all_day: formData.is_all_day,
      location: formData.location.trim() || null,
      is_virtual: formData.is_virtual,
      virtual_url: formData.virtual_url.trim() || null,
      virtual_platform: formData.virtual_platform || null,
      is_location_tbd: formData.is_location_tbd,
      images: formData.images,
      is_free: formData.pricing_type === "free",
      pricing_type: formData.pricing_type,
      price: formData.pricing_type === "single_price" ? parseFloat(formData.price) : null,
      ticket_types: formData.pricing_type === "multiple_tickets" ? formData.ticket_types : null,
      is_pay_what_you_wish: formData.is_pay_what_you_wish,
      min_price: formData.is_pay_what_you_wish ? parseFloat(formData.min_price) : null,
      event_types: formData.event_types,
      networks: formData.networks,
      age_info: formData.age_preset === "Custom" ? customAge : formData.age_preset,
      capacity: formData.capacity ? parseInt(formData.capacity) : null,
      is_recurring: formData.is_recurring,
      recurring_pattern: formData.is_recurring ? formData.recurring_pattern : null,
      recurring_days: formData.is_recurring ? formData.recurring_days : null,
      recurring_end_date: formData.is_recurring && formData.recurring_end_date ? 
        (formData.recurring_end_date instanceof Date ? formData.recurring_end_date.toISOString() : formData.recurring_end_date) : null,
      accessibility_features: formData.accessibility_features,
      accepts_rsvps: formData.accepts_rsvps,
      additional_notes: formData.additional_notes.trim() || null,
      punch_pass_eligible: formData.punch_pass_eligible,
      punch_cost: formData.punch_pass_eligible ? formData.punch_cost : null,
      status: asDraft ? "draft" : "published",
    };

    onSubmit(submitData, asDraft);
    if (!asDraft) {
      localStorage.removeItem("event_draft");
      toast.success("Event published successfully! It's now visible to the public.");
    } else {
      toast.success("Event saved as draft. You can edit it later from your dashboard.");
    }
    setHasUnsavedChanges(false);
  };

  const toggleEventType = (type) => {
    setFormData(prev => ({
      ...prev,
      event_types: prev.event_types.includes(type)
        ? prev.event_types.filter(t => t !== type)
        : [...prev.event_types, type],
    }));
  };

  const toggleNetwork = (network) => {
    setFormData(prev => ({
      ...prev,
      networks: prev.networks.includes(network)
        ? prev.networks.filter(n => n !== network)
        : [...prev.networks, network],
    }));
  };

  const toggleAccessibility = (feature) => {
    setFormData(prev => ({
      ...prev,
      accessibility_features: prev.accessibility_features.includes(feature)
        ? prev.accessibility_features.filter(f => f !== feature)
        : [...prev.accessibility_features, feature],
    }));
  };

  const getEndTime = () => {
    if (!formData.start_date || !formData.start_time || formData.is_all_day) return "";
    const [hours, minutes] = formData.start_time.split(":");
    const start = new Date(formData.start_date);
    start.setHours(parseInt(hours), parseInt(minutes));
    const end = addMinutes(start, formData.duration_minutes);
    return format(end, "h:mm a");
  };

  const calculateDurationFromEndTime = () => {
    if (!formData.start_date || !formData.start_time || !endTime) return 0;
    const [startHours, startMinutes] = formData.start_time.split(":");
    const [endHours, endMinutes] = endTime.split(":");
    
    const startDate = endDate || formData.start_date;
    const start = new Date(startDate);
    start.setHours(parseInt(startHours), parseInt(startMinutes));
    
    const end = new Date(endDate || formData.start_date);
    end.setHours(parseInt(endHours), parseInt(endMinutes));
    
    const diffMs = end - start;
    return Math.max(0, Math.floor(diffMs / 60000)); // convert to minutes
  };

  const getEventRunTime = () => {
    if (!formData.start_date || !formData.start_time || formData.is_all_day) return "";
    
    const [hours, minutes] = formData.start_time.split(":");
    const start = new Date(formData.start_date);
    start.setHours(parseInt(hours), parseInt(minutes));
    
    let end;
    let duration;
    
    if (durationMode === "end_time" && endTime) {
      duration = calculateDurationFromEndTime();
      end = addMinutes(start, duration);
    } else {
      duration = formData.duration_minutes;
      end = addMinutes(start, formData.duration_minutes);
    }
    
    const startFormatted = format(start, "h:mm a");
    const endFormatted = format(end, "h:mm a");
    const durationHours = Math.floor(duration / 60);
    const durationMins = duration % 60;
    
    let durationText = "";
    if (durationHours > 0 && durationMins > 0) {
      durationText = `${durationHours} hr ${durationMins} min`;
    } else if (durationHours > 0) {
      durationText = `${durationHours} hr`;
    } else {
      durationText = `${durationMins} min`;
    }
    
    return `Event runs ${startFormatted} – ${endFormatted} (${durationText})`;
  };

  const handleClose = () => {
    if (hasUnsavedChanges) {
      if (confirm("You have unsaved changes. Are you sure you want to leave?")) {
        setHasUnsavedChanges(false);
        onOpenChange(false);
      }
    } else {
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-slate-900 border-slate-800 max-w-4xl max-h-[90vh] overflow-y-auto [&>button]:text-slate-400 [&>button]:hover:text-amber-500 [&>button]:hover:border-amber-500 [&>button]:transition-colors w-[95vw] sm:w-full">
        <DialogHeader className="border-b border-slate-800 pb-4">
            <DialogTitle className="text-xl sm:text-2xl font-bold text-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <span>{event ? "Edit Event" : "Create New Event"}</span>
              {lastSaved && (
                <span className="text-xs text-slate-500 font-normal">
                  Last saved: {format(lastSaved, "h:mm a")}
                </span>
              )}
            </DialogTitle>
          </DialogHeader>

        <div className="space-y-6 sm:space-y-8 py-3 sm:py-4" ref={formRef}>
          {/* Section 1: Basic Event Info */}
          <div className="space-y-4 sm:space-y-6 p-4 sm:p-6 bg-slate-800/50 border border-slate-700 rounded-xl">
              <h3 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                <Info className="h-5 w-5 text-amber-500" />
                Basic Information
              </h3>

            {/* Title */}
            <div className="space-y-2" data-error="title">
              <Label className="text-slate-200">
                Event Title <span className="text-red-400">*</span>
              </Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Summer Art Workshop"
                maxLength={100}
                className={cn(
                  "bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-amber-500 hover:border-amber-500/50 transition-colors",
                  errors.title && "border-red-500 focus:border-red-500"
                )}
              />
              <p className="text-xs text-slate-400">{formData.title.length} / 100 characters</p>
              {errors.title && <p className="text-red-400 text-sm flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.title}</p>}
            </div>

            {/* Date & Time */}
            <div className="space-y-4">
              <div className="space-y-2" data-error="start_date">
                <Label className="text-slate-200">
                  Start Date <span className="text-red-400">*</span>
                </Label>
                <Popover open={startDatePopoverOpen} onOpenChange={setStartDatePopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left bg-slate-800 border-slate-700 hover:bg-slate-700 hover:border-amber-500/50 transition-colors text-slate-100",
                        errors.start_date && "border-red-500"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4 text-slate-100" />
                      {formData.start_date ? format(formData.start_date, "PPP") : "Select date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-slate-900 border-slate-700">
                    <Calendar
                      mode="single"
                      selected={formData.start_date}
                      onSelect={(date) => {
                        setFormData({ ...formData, start_date: date });
                        setStartDatePopoverOpen(false);
                      }}
                      initialFocus
                      className="bg-slate-900"
                      disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                    />
                  </PopoverContent>
                </Popover>
                {errors.start_date && <p className="text-red-400 text-sm flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.start_date}</p>}
              </div>

              {/* Virtual Event Toggle */}
              <button
                type="button"
                onClick={() => setFormData({ ...formData, is_virtual: !formData.is_virtual })}
                className={cn(
                  "flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all border",
                  formData.is_virtual
                    ? "bg-amber-500 text-slate-900 border-amber-500"
                    : "bg-slate-800 text-slate-300 border-slate-700 hover:border-amber-500/50 hover:bg-slate-700"
                )}
              >
                <Video className="h-4 w-4" />
                <span>Virtual/Online Event</span>
              </button>

              {!formData.is_all_day && (
                <div className="space-y-2">
                  <Label className="text-slate-200">Start Time</Label>
                  <div className="relative flex items-center gap-3 px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg hover:border-amber-500/50 transition-colors">
                    <Clock className="h-4 w-4 text-slate-100 flex-shrink-0 pointer-events-none" />
                    <Input
                      type="time"
                      value={formData.start_time}
                      onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                      className="bg-transparent border-none text-slate-200 p-0 focus:border-none focus:ring-0 cursor-pointer flex-1 h-auto"
                      style={{
                        colorScheme: 'dark'
                      }}
                    />
                    <style dangerouslySetInnerHTML={{__html: `
                      input[type="time"]::-webkit-calendar-picker-indicator {
                        cursor: pointer;
                        position: absolute;
                        inset: 0;
                        width: 100%;
                        height: 100%;
                        opacity: 0;
                      }
                      input[type="time"]::-webkit-datetime-edit,
                      input[type="time"]::-webkit-datetime-edit-fields-wrapper,
                      input[type="time"]::-webkit-datetime-edit-hour-field,
                      input[type="time"]::-webkit-datetime-edit-minute-field,
                      input[type="time"]::-webkit-datetime-edit-ampm-field {
                        color: #e2e8f0;
                      }
                    `}} />
                  </div>
                </div>
              )}
            </div>

            {/* Duration */}
            <div className="space-y-4">
              <Label className="text-slate-200">How long is the event?</Label>

              {/* Duration Tiles */}
              <div className="grid grid-cols-3 sm:flex sm:flex-wrap gap-2">
                {DURATION_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      const isSelected = durationMode === "fixed" && formData.duration_minutes === preset.minutes;
                      if (isSelected) {
                        setDurationMode("end_time");
                      } else {
                        setFormData({ ...formData, duration_minutes: preset.minutes, is_all_day: false });
                        setDurationMode("fixed");
                      }
                    }}
                    className={cn(
                      "px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all",
                      durationMode === "fixed" && formData.duration_minutes === preset.minutes
                        ? "bg-amber-500 text-black"
                        : "bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-500"
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Optional end time note */}
              {durationMode === "fixed" && (
                <p className="text-xs text-slate-400 pt-1">Or click a duration again to set a custom end time</p>
              )}

              {/* End Time & End Date - only show when not in fixed duration mode */}
              {durationMode === "end_time" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label className="text-slate-200 text-sm">End Time</Label>
                      <div className="relative flex items-center gap-3 px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg hover:border-amber-500/50 transition-colors">
                        <Clock className="h-4 w-4 text-slate-100 flex-shrink-0 pointer-events-none" />
                        <Input
                          type="time"
                          value={endTime}
                          onChange={(e) => {
                            setEndTime(e.target.value);
                            const duration = calculateDurationFromEndTime();
                            if (duration > 0) {
                              setFormData({ ...formData, duration_minutes: duration, is_all_day: false });
                            }
                          }}
                          onFocus={() => setDurationMode("end_time")}
                          className="bg-transparent border-none text-slate-200 p-0 focus:border-none focus:ring-0 cursor-pointer flex-1 h-auto"
                          style={{
                            colorScheme: 'dark'
                          }}
                        />
                        <style dangerouslySetInnerHTML={{__html: `
                          input[type="time"]::-webkit-calendar-picker-indicator {
                            cursor: pointer;
                            position: absolute;
                            inset: 0;
                            width: 100%;
                            height: 100%;
                            opacity: 0;
                          }
                          input[type="time"]::-webkit-datetime-edit,
                          input[type="time"]::-webkit-datetime-edit-fields-wrapper,
                          input[type="time"]::-webkit-datetime-edit-hour-field,
                          input[type="time"]::-webkit-datetime-edit-minute-field,
                          input[type="time"]::-webkit-datetime-edit-ampm-field {
                            color: #e2e8f0;
                          }
                        `}} />
                      </div>
                    </div>

                    </div>
                    </div>
                    )}

              {/* Event run time - always visible */}
              {formData.start_time && !formData.is_all_day && (
                <p className="text-sm text-slate-400 pt-2">
                  {getEventRunTime()}
                </p>
              )}
              </div>

              {/* Ends on (Optional) - only show when using end time mode */}
              {durationMode === "end_time" && (
                <div className="space-y-2">
                  <Label className="text-slate-200">Ends on (Optional)</Label>
                  <Popover open={endDatePopoverOpen} onOpenChange={setEndDatePopoverOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left bg-slate-800 border-slate-700 hover:bg-slate-700 hover:border-amber-500/50 transition-colors text-slate-100"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4 text-slate-100" />
                        {endDate ? format(endDate, "PPP") : "Same day"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 bg-slate-900 border-slate-700">
                      <Calendar
                        mode="single"
                        selected={endDate}
                        onSelect={(date) => {
                          setEndDate(date);
                          setDurationMode("end_time");
                          const duration = calculateDurationFromEndTime();
                          if (duration > 0) {
                            setFormData({ ...formData, duration_minutes: duration, is_all_day: false });
                          }
                          setEndDatePopoverOpen(false);
                        }}
                        className="bg-slate-900"
                        disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              )}

              {/* Duration section wrapper */}
              <div className="space-y-4">
                  {/* This event repeats - moved here */}
                  {hasFeature('recurring') ? (
                    <>
                      <div 
                        onClick={() => {
                          if (!endDate || (endDate && formData.start_date && endDate.toDateString() === formData.start_date.toDateString())) {
                            setFormData({ ...formData, is_recurring: !formData.is_recurring });
                          }
                        }}
                        className={cn(
                          "flex items-center justify-between p-4 bg-slate-800/50 border border-slate-700 rounded-xl mt-2 transition-colors",
                          endDate && formData.start_date && endDate.toDateString() !== formData.start_date.toDateString()
                            ? "opacity-50 cursor-not-allowed"
                            : "hover:border-amber-500/50 cursor-pointer"
                        )}
                      >
                        <div className="flex-1 pointer-events-none">
                          <Label className="text-slate-200 font-medium">This event repeats</Label>
                          <p className="text-slate-400 text-sm">Create multiple event instances on a schedule</p>
                        </div>
                        <Switch
                          checked={formData.is_recurring}
                          disabled={endDate && formData.start_date && endDate.toDateString() !== formData.start_date.toDateString()}
                          onCheckedChange={(checked) => setFormData({ ...formData, is_recurring: checked })}
                          className="data-[state=checked]:bg-amber-500"
                        />
                      </div>
                      {endDate && formData.start_date && endDate.toDateString() !== formData.start_date.toDateString() && (
                        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                          <p className="text-xs text-amber-500">
                            <AlertCircle className="h-3 w-3 inline mr-1" />
                            Events with different start and end dates cannot be repeated. You can duplicate this event after creating it.
                          </p>
                        </div>
                      )}
                    </>
                  ) : (
                  <div className="relative pt-2">
                    <div className="flex items-center gap-3 opacity-50">
                      <Checkbox id="recurring-locked" disabled />
                      <Label className="text-slate-400">
                        This event repeats
                      </Label>
                      <Lock className="h-4 w-4 text-amber-500" />
                    </div>
                    <p className="text-xs text-slate-400 mt-1 ml-7">
                      Recurring events require Community tier or higher.{' '}
                      <button
                        type="button"
                        onClick={() => window.open('https://hub.locallane.com/pricing?target=community', '_blank')}
                        className="text-amber-500 hover:underline"
                      >
                        Upgrade now
                      </button>
                    </p>
                  </div>
                )}

                {formData.is_recurring && (
                  <div className="space-y-4 pl-7">
                    <div className="space-y-2">
                      <Label className="text-slate-200">Pattern</Label>
                      <Select
                        value={formData.recurring_pattern}
                        onValueChange={(value) => setFormData({ ...formData, recurring_pattern: value })}
                      >
                        <SelectTrigger className="bg-slate-800 border-slate-700 text-slate-100 hover:border-amber-500/50 transition-colors">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-800 border-slate-700">
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="biweekly">Bi-weekly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="custom">Custom</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {formData.recurring_pattern === "weekly" && (
                      <div className="space-y-2">
                        <Label className="text-slate-200">Repeats on</Label>
                        <div className="flex flex-wrap gap-2">
                          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                            <button
                              key={day}
                              type="button"
                              onClick={() => {
                                const days = formData.recurring_days.includes(day)
                                  ? formData.recurring_days.filter(d => d !== day)
                                  : [...formData.recurring_days, day];
                                setFormData({ ...formData, recurring_days: days });
                              }}
                              className={cn(
                                "px-3 py-1 rounded text-sm transition-all",
                                formData.recurring_days.includes(day)
                                  ? "bg-amber-500 text-black"
                                  : "bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-500/50"
                              )}
                            >
                              {day}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label className="text-slate-200">Ends on (Optional)</Label>
                      <Popover open={recurringEndDatePopoverOpen} onOpenChange={setRecurringEndDatePopoverOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="w-full justify-start text-left bg-slate-800 border-slate-700 hover:bg-slate-700 hover:border-amber-500/50 transition-colors text-slate-100"
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {formData.recurring_end_date ? format(formData.recurring_end_date, "PPP") : "Select end date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 bg-slate-900 border-slate-700">
                          <Calendar
                            mode="single"
                            selected={formData.recurring_end_date}
                            onSelect={(date) => {
                              setFormData({ ...formData, recurring_end_date: date });
                              setRecurringEndDatePopoverOpen(false);
                            }}
                            className="bg-slate-900"
                            disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                      <p className="text-xs text-amber-500">
                        <AlertCircle className="h-3 w-3 inline mr-1" />
                        Each occurrence will be created as a separate event
                      </p>
                    </div>
                  </div>
                )}
              </div>

            {/* Location Options */}
            <div className="space-y-4">
              {!formData.is_virtual && (
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, is_location_tbd: !formData.is_location_tbd })}
                  className={cn(
                    "flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all border",
                    formData.is_location_tbd
                      ? "bg-amber-500 text-slate-900 border-amber-500"
                      : "bg-slate-800 text-slate-300 border-slate-700 hover:border-amber-500/50 hover:bg-slate-700"
                  )}
                >
                  <span>Location TBD</span>
                </button>
              )}

              {formData.is_virtual ? (
                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2" data-error="virtual_url">
                    <Label className="text-slate-200">
                      Virtual Meeting Link <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      value={formData.virtual_url}
                      onChange={(e) => setFormData({ ...formData, virtual_url: e.target.value })}
                      placeholder="https://zoom.us/j/..."
                      className={cn(
                        "bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500 hover:border-amber-500/50 transition-colors",
                        errors.virtual_url && "border-red-500 focus:border-red-500"
                      )}
                    />
                    {errors.virtual_url && <p className="text-red-400 text-sm flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.virtual_url}</p>}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-slate-200">Platform</Label>
                    <Select
                      value={formData.virtual_platform}
                      onValueChange={(value) => setFormData({ ...formData, virtual_platform: value })}
                    >
                      <SelectTrigger className="bg-slate-800 border-slate-700 text-slate-300 hover:border-amber-500/50 transition-colors">
                        <SelectValue placeholder="Select platform" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-800 border-slate-700 [&_[role=option]]:text-slate-300 [&_[role=option]]:bg-transparent [&_[role=option]]:border [&_[role=option]]:border-transparent [&_[role=option]:hover]:bg-transparent [&_[role=option]:hover]:border-amber-500 [&_[role=option]:focus]:bg-transparent [&_[role=option][data-state=checked]]:bg-transparent [&_[role=option][data-state=checked]]:text-slate-300">
                        <SelectItem value="zoom">Zoom</SelectItem>
                        <SelectItem value="google_meet">Google Meet</SelectItem>
                        <SelectItem value="teams">Microsoft Teams</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ) : (
                <div className="space-y-2" data-error="location">
                  <Label className="text-slate-200">
                    Location {!formData.is_location_tbd && <span className="text-red-400">*</span>}
                  </Label>
                  <Input
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder={formData.is_location_tbd ? "Location to be announced" : "e.g., 123 Main St, Austin, TX"}
                    disabled={formData.is_location_tbd}
                    className={cn(
                      "bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-amber-500 hover:border-amber-500/50 transition-colors",
                      errors.location && "border-red-500 focus:border-red-500"
                    )}
                  />
                  {errors.location && <p className="text-red-400 text-sm flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.location}</p>}
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Event Details */}
          <div className="space-y-4 sm:space-y-6 p-4 sm:p-6 bg-slate-800/20 border border-slate-700 rounded-xl">
            <h3 className="text-base sm:text-lg font-bold text-slate-100">Event Details</h3>

            {/* Description */}
            <div className="space-y-2" data-error="description">
              <Label className="text-slate-200">
                Description <span className="text-red-400">*</span>
              </Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe your event... Include what's happening, who should attend, what to bring, etc."
                rows={6}
                maxLength={2000}
                className={cn(
                  "bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-amber-500 hover:border-amber-500/50 transition-colors resize-none",
                  errors.description && "border-red-500 focus:border-red-500"
                )}
              />
              <p className="text-xs text-slate-400">
                {formData.description.length} / 2000 characters
                {formData.description.length < 100 && " • 100+ characters recommended"}
              </p>
              {errors.description && <p className="text-red-400 text-sm flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.description}</p>}
            </div>

            {/* Images */}
            <div className="space-y-3">
              <Label className="text-slate-200">Event Images (Max 3)</Label>
              <p className="text-xs text-slate-400">First image will be the hero image. Recommended: 1200×675px (16:9)</p>
              
              <div className="flex flex-wrap gap-4">
                {formData.images.map((img, index) => (
                  <div key={index} className="relative group">
                    <img src={img} alt="" className="w-32 h-32 object-cover rounded-lg" />
                    <div className="absolute top-1 right-1 bg-slate-900/80 px-2 py-1 rounded text-xs text-slate-300">
                      {index === 0 ? "Hero" : `Image ${index + 1}`}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute bottom-1 right-1 p-1 bg-red-600 rounded hover:bg-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Trash2 className="h-4 w-4 text-white" />
                    </button>
                  </div>
                ))}
                
                {formData.images.length < 3 && (
                  <label className="w-32 h-32 border-2 border-dashed border-slate-700 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-amber-500 transition-colors">
                    <Upload className="h-6 w-6 text-slate-400" />
                    <span className="text-xs text-slate-400 mt-1">Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Pricing */}
          <div className="space-y-4 sm:space-y-6 p-4 sm:p-6 bg-slate-800/50 border border-slate-700 rounded-xl">
            <h3 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-amber-500" />
              Pricing & Tickets
            </h3>

            {/* Pricing Type Selector */}
            <div className="space-y-3" data-error="pricing_type">
              <Label className="text-slate-200">Pricing Type</Label>
              <div className="grid grid-cols-2 gap-2">
                {["free", "single_price", "multiple_tickets", "pay_what_you_wish"].map((type) => {
                  const isLocked = type === "multiple_tickets" && !hasFeature('multiple_tickets');
                  const isDisabled = isLocked || (type === "free" && formData.punch_pass_eligible);
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => !isDisabled && setFormData({ ...formData, pricing_type: type })}
                      disabled={isDisabled}
                      className={cn(
                        "px-2 sm:px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all relative",
                        formData.pricing_type === type
                          ? "bg-amber-500 text-black"
                          : isDisabled
                          ? "bg-slate-800/50 text-slate-500 border border-slate-700 cursor-not-allowed"
                          : "bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-500/50"
                      )}
                    >
                      {type === "free" && "Free"}
                      {type === "single_price" && "Single Price"}
                      {type === "multiple_tickets" && (
                        <>
                          Multiple Tickets
                          {isLocked && <Lock className="h-3 w-3 ml-1 inline" />}
                        </>
                      )}
                      {type === "pay_what_you_wish" && "Pay What You Wish"}
                    </button>
                  );
                })}
              </div>
              {!hasFeature('multiple_tickets') && (
                <p className="text-xs text-slate-400">
                  Multiple ticket types require Community tier.{' '}
                  <button
                    type="button"
                    onClick={() => window.open('https://hub.locallane.com/pricing?target=community', '_blank')}
                    className="text-amber-500 hover:underline"
                  >
                    Upgrade
                  </button>
                </p>
              )}
              {formData.punch_pass_eligible && (
                <p className="text-xs text-amber-400">
                  <AlertCircle className="h-3 w-3 inline mr-1" />
                  Punch Pass events cannot be free
                </p>
              )}
              {errors.pricing_type && <p className="text-red-400 text-sm flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.pricing_type}</p>}
            </div>

            {/* Single Price */}
            {formData.pricing_type === "single_price" && (
              <div className="space-y-2" data-error="price">
                <Label className="text-slate-200">
                  Price <span className="text-red-400">*</span>
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="0.00"
                    className={cn(
                      "bg-slate-800 border-slate-700 text-slate-100 pl-8 focus:border-amber-500 hover:border-amber-500/50 transition-colors",
                      errors.price && "border-red-500 focus:border-red-500"
                    )}
                  />
                </div>
                {errors.price && <p className="text-red-400 text-sm flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.price}</p>}
              </div>
            )}

            {/* Multiple Tickets */}
            {formData.pricing_type === "multiple_tickets" && (
              <div className="space-y-3" data-error="ticket_types">
                {formData.ticket_types.map((ticket, index) => (
                  <div key={index} className="flex gap-2 items-start p-3 bg-slate-800 rounded-lg">
                    <div className="flex-1 grid grid-cols-3 gap-2">
                      <Input
                        placeholder="Tier name"
                        value={ticket.name}
                        onChange={(e) => updateTicketType(index, "name", e.target.value)}
                        className="bg-slate-700 border-slate-600 text-slate-100 hover:border-amber-500/50 transition-colors"
                      />
                      <Input
                        type="number"
                        placeholder="Price"
                        value={ticket.price}
                        onChange={(e) => updateTicketType(index, "price", e.target.value)}
                        className="bg-slate-700 border-slate-600 text-slate-100 hover:border-amber-500/50 transition-colors"
                      />
                      <Input
                        type="number"
                        placeholder="Limit (optional)"
                        value={ticket.quantity_limit || ""}
                        onChange={(e) => updateTicketType(index, "quantity_limit", e.target.value ? parseInt(e.target.value) : null)}
                        className="bg-slate-700 border-slate-600 text-slate-100 hover:border-amber-500/50 transition-colors"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeTicketType(index)}
                      className="text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  onClick={addTicketType}
                  className="w-full bg-amber-500 hover:bg-amber-400 text-black font-bold"
                >
                  + Add Ticket Type
                </Button>
                {errors.ticket_types && <p className="text-red-400 text-sm flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.ticket_types}</p>}
              </div>
            )}

            {/* Pay What You Wish */}
            {formData.pricing_type === "pay_what_you_wish" && (
              <div className="space-y-2">
                <Label className="text-slate-200">Minimum Suggested Price</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">$</span>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.min_price}
                    onChange={(e) => setFormData({ ...formData, min_price: e.target.value })}
                    placeholder="5.00"
                    className="bg-slate-800 border-slate-700 text-slate-100 pl-8 focus:border-amber-500 hover:border-amber-500/50 transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Punch Pass */}
            {hasFeature('punch_pass') ? (
              <div className="space-y-3">
                <div 
                  onClick={() => {
                    const checked = !formData.punch_pass_eligible;
                    const updates = { punch_pass_eligible: checked };
                    // If enabling punch pass and pricing is free, clear pricing type
                    if (checked && formData.pricing_type === "free") {
                      updates.pricing_type = "";
                    }
                    setFormData({ ...formData, ...updates });
                  }}
                  className="flex items-center justify-between p-4 bg-slate-800/50 border border-slate-700 rounded-xl hover:border-amber-500/50 transition-colors cursor-pointer"
                >
                  <div className="flex-1 pointer-events-none">
                    <Label className="text-slate-200 font-medium">Punch Pass Eligible</Label>
                    <p className="text-slate-400 text-sm">This event accepts Punch Pass payments</p>
                  </div>
                  <Switch
                    checked={formData.punch_pass_eligible}
                    onCheckedChange={(checked) => {
                      const updates = { punch_pass_eligible: checked };
                      // If enabling punch pass and pricing is free, clear pricing type
                      if (checked && formData.pricing_type === "free") {
                        updates.pricing_type = "";
                      }
                      setFormData({ ...formData, ...updates });
                    }}
                    className="data-[state=checked]:bg-amber-500"
                  />
                </div>
                {formData.punch_pass_eligible && (
                  <div className="pl-0 sm:pl-4">
                    <Label className="text-slate-200 mb-2 block">Punch Cost</Label>
                    <div className="grid grid-cols-5 sm:flex gap-2">
                      {[1, 2, 3, 4, 5].map((cost) => (
                        <button
                          key={cost}
                          type="button"
                          onClick={() => setFormData({ ...formData, punch_cost: cost })}
                          className={cn(
                            "px-2 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all",
                            formData.punch_cost === cost
                              ? "bg-amber-500 text-black"
                              : "bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-500/50"
                          )}
                        >
                          {cost} {cost === 1 ? 'punch' : 'punches'}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400 mt-2">
                      You earn 85% of punch value (${(formData.punch_cost || 1) * 0.85} per redemption)
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="relative">
                <div className="p-4 bg-slate-800/50 border border-slate-700 rounded-xl opacity-50">
                  <div className="flex items-center gap-3">
                    <Checkbox disabled />
                    <div>
                      <Label className="text-slate-400">Punch Pass Eligible</Label>
                      <p className="text-slate-500 text-sm">This event accepts Punch Pass payments</p>
                    </div>
                  </div>
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <Lock className="h-6 w-6 text-amber-500 mx-auto mb-1" />
                    <p className="text-xs text-slate-300 font-medium">Community tier required</p>
                    <button
                      type="button"
                      onClick={() => window.open('https://hub.locallane.com/pricing?target=community', '_blank')}
                      className="text-xs text-amber-500 hover:underline mt-1"
                    >
                      Upgrade now
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Categorization */}
          <div className="space-y-4 sm:space-y-6 p-4 sm:p-6 bg-slate-800/20 border border-slate-700 rounded-xl">
            <h3 className="text-base sm:text-lg font-bold text-slate-100">Categorization</h3>

            {/* Event Types */}
            <div className="space-y-3" data-error="event_types">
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
                      "px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all",
                      formData.event_types.includes(type.value)
                        ? "bg-amber-500 text-black"
                        : "bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-500/50"
                    )}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
              {errors.event_types && <p className="text-red-400 text-sm flex items-center gap-1"><AlertCircle className="h-3 w-3" />{errors.event_types}</p>}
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
                      "px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all",
                      formData.networks.includes(network)
                        ? "bg-amber-500 text-black"
                        : "bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-500/50"
                    )}
                  >
                    {network}
                  </button>
                ))}
              </div>
            </div>

            {/* Age/Audience */}
            <div className="space-y-3">
              <Label className="text-slate-200">Age/Audience Info (Optional)</Label>
              <div className="flex flex-wrap gap-2">
                {AGE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setFormData({ 
                      ...formData, 
                      age_preset: formData.age_preset === preset ? "" : preset 
                    })}
                    className={cn(
                      "px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all",
                      formData.age_preset === preset
                        ? "bg-amber-500 text-black"
                        : "bg-slate-800 text-slate-300 border border-slate-700 hover:border-amber-500/50"
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              {formData.age_preset === "Custom" && (
                <Input
                  value={customAge}
                  onChange={(e) => setCustomAge(e.target.value)}
                  placeholder="e.g., Families with young children"
                  className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500 hover:border-amber-500/50 transition-colors"
                />
              )}
            </div>

            {/* Capacity */}
            <div className="space-y-2">
              <Label className="text-slate-200">Capacity (Optional)</Label>
              <Input
                type="number"
                min="1"
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                placeholder="e.g., 50"
                className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500 hover:border-amber-500/50 transition-colors"
              />
              <p className="text-xs text-slate-400">Leave blank for unlimited capacity</p>
            </div>
          </div>



          {/* Section 6: Accessibility */}
          {hasFeature('accessibility_features') ? (
            <div className="space-y-4 sm:space-y-6 p-4 sm:p-6 bg-slate-800/20 border border-slate-700 rounded-xl">
              <h3 className="text-base sm:text-lg font-bold text-slate-100 flex items-center gap-2">
                <Users className="h-5 w-5 text-amber-500" />
                Accessibility & Inclusion
              </h3>

              <div className="space-y-3">
                {ACCESSIBILITY_OPTIONS.map((option) => (
                  <div 
                    key={option.value} 
                    onClick={() => toggleAccessibility(option.value)}
                    className="flex items-center gap-3 p-4 rounded-lg border border-slate-700 hover:border-amber-500/50 transition-colors cursor-pointer bg-slate-800/50"
                  >
                    <Checkbox
                      id={option.value}
                      checked={formData.accessibility_features.includes(option.value)}
                      onCheckedChange={() => toggleAccessibility(option.value)}
                      className={formData.accessibility_features.includes(option.value) ? "[&>span]:bg-green-500 [&>span]:border-green-500" : ""}
                    />
                    <Label htmlFor={option.value} className="text-slate-200 cursor-pointer flex-1">
                      {option.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Section 7: Additional Settings */}
          <div className="space-y-4 sm:space-y-6 p-4 sm:p-6 bg-slate-800/50 border border-slate-700 rounded-xl">
            <h3 className="text-base sm:text-lg font-bold text-slate-100">Additional Settings</h3>

            <div 
              onClick={() => setFormData({ ...formData, accepts_rsvps: !formData.accepts_rsvps })}
              className="flex items-center gap-3 p-4 rounded-lg border border-slate-700 hover:border-amber-500/50 transition-colors cursor-pointer bg-slate-800/50"
            >
              <Checkbox
                id="rsvps"
                checked={formData.accepts_rsvps}
                onCheckedChange={(checked) => setFormData({ ...formData, accepts_rsvps: checked })}
                className={formData.accepts_rsvps ? "[&>span]:bg-green-500 [&>span]:border-green-500" : ""}
              />
              <Label htmlFor="rsvps" className="text-slate-200 cursor-pointer flex-1">
                Accept RSVPs for this event
              </Label>
            </div>

            <div className="space-y-2">
              <Label className="text-slate-200">Additional Notes (Optional)</Label>
              <Textarea
                value={formData.additional_notes}
                onChange={(e) => setFormData({ ...formData, additional_notes: e.target.value })}
                placeholder="Parking details, what to bring, etc."
                rows={3}
                maxLength={500}
                className="bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-amber-500 hover:border-amber-500/50 transition-colors resize-none"
              />
              <p className="text-xs text-slate-400">{formData.additional_notes.length} / 500 characters</p>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-3 pt-4 border-t border-slate-800">
            <Button
              type="button"
              onClick={() => onOpenChange(false)}
              className="bg-transparent border-none text-slate-400 hover:text-slate-300 hover:underline hover:bg-transparent w-full sm:w-auto px-6 sm:px-8 py-3 shadow-none order-3 sm:order-1"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => handleSubmit(true)}
              disabled={isSubmitting}
              className="bg-transparent border border-slate-600 text-slate-200 hover:bg-slate-800 hover:border-slate-500 w-full sm:w-auto px-6 sm:px-8 py-3 order-2 sm:order-2"
            >
              Save as Draft
            </Button>
            <Button
              onClick={() => handleSubmit(false)}
              disabled={isSubmitting}
              className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-bold w-full sm:w-auto px-6 sm:px-8 py-3 order-1 sm:order-3"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  {event ? "Publishing Update..." : "Publishing..."}
                </>
              ) : (
                event ? "Publish Update" : "Publish Event"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}