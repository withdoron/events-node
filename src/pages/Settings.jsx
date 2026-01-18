import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Save, Loader2, Building2, Mail, Phone, Globe, Instagram, Facebook, Upload, X, CheckCircle2, Link2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export default function Settings() {
  const queryClient = useQueryClient();

  const { data: organizations = [], isLoading } = useQuery({
    queryKey: ["organizations"],
    queryFn: () => base44.entities.Organization.list(),
  });

  const organization = organizations[0];

  const [formData, setFormData] = useState({
    name: "",
    tagline: "",
    description: "",
    logo_url: "",
    contact_email: "",
    contact_phone: "",
    website_url: "",
    instagram_url: "",
    facebook_url: "",
  });

  const [hubSettings, setHubSettings] = useState({
    api_key: "",
    spoke_id: "",
    webhook_secret: "",
  });

  const [uploading, setUploading] = useState(false);
  const [showSecrets, setShowSecrets] = useState({
    api_key: false,
    webhook_secret: false,
  });

  useEffect(() => {
    if (organization) {
      setFormData({
        name: organization.name || "",
        tagline: organization.tagline || "",
        description: organization.description || "",
        logo_url: organization.logo_url || "",
        contact_email: organization.contact_email || "",
        contact_phone: organization.contact_phone || "",
        website_url: organization.website_url || "",
        instagram_url: organization.instagram_url || "",
        facebook_url: organization.facebook_url || "",
      });
    }
  }, [organization]);

  // Load hub settings from environment/secrets
  useEffect(() => {
    const loadHubSettings = async () => {
      try {
        // In a real implementation, you'd fetch these from your backend
        // For now, we'll use placeholder values
        setHubSettings({
          api_key: process.env.LOCAL_LANE_API_KEY || "",
          spoke_id: process.env.SPOKE_ID || "",
          webhook_secret: process.env.SPOKE_WEBHOOK_SECRET || "",
        });
      } catch (error) {
        console.error("Failed to load hub settings:", error);
      }
    };
    loadHubSettings();
  }, []);

  const updateMutation = useMutation({
    mutationFn: (data) => {
      if (organization) {
        return base44.entities.Organization.update(organization.id, data);
      } else {
        return base44.entities.Organization.create(data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      toast.success("Settings saved successfully!");
    },
    onError: () => {
      toast.error("Failed to save settings");
    },
  });

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      setFormData((prev) => ({ ...prev, logo_url: result.file_url }));
      toast.success("Logo uploaded!");
    } catch (error) {
      toast.error("Failed to upload logo");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateMutation.mutate(formData);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-100">Settings</h1>
          <p className="text-slate-400 mt-1">
            Manage your organization profile and settings
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Subscription Tier */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
            <h2 className="text-lg font-bold text-slate-100 mb-4">
              Subscription
            </h2>
            <div className="flex items-center justify-between">
              <div>
                <Badge
                  className={cn(
                    "text-sm px-3 py-1",
                    organization?.subscription_tier === "tier2"
                      ? "bg-amber-500/20 text-amber-500 border-amber-500"
                      : "bg-slate-700 text-slate-300 border-slate-600"
                  )}
                >
                  {organization?.subscription_tier === "tier2"
                    ? "Tier 2 · Punch Pass"
                    : "Basic Plan"}
                </Badge>
                <p className="text-slate-400 text-sm mt-2">
                  {organization?.subscription_tier === "tier2"
                    ? "Your events can accept Punch Pass payments"
                    : "Upgrade to Tier 2 to enable Punch Pass"}
                </p>
              </div>
              {organization?.subscription_tier !== "tier2" && (
                <Button
                  type="button"
                  variant="outline"
                  className="border-amber-500 text-amber-500 hover:bg-amber-500/10"
                >
                  Upgrade
                </Button>
              )}
            </div>
          </div>

          {/* Organization Profile */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Building2 className="h-5 w-5 text-amber-500" />
              Organization Profile
            </h2>

            {/* Logo Upload */}
            <div className="space-y-2">
              <Label className="text-slate-200">Organization Logo</Label>
              <div className="flex items-start gap-4">
                {formData.logo_url ? (
                  <div className="relative">
                    <img
                      src={formData.logo_url}
                      alt="Organization logo"
                      className="w-24 h-24 rounded-xl object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, logo_url: "" }))
                      }
                      className="absolute -top-2 -right-2 p-1 bg-red-500 rounded-full text-white hover:bg-red-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <label
                    className={cn(
                      "w-24 h-24 rounded-xl border-2 border-dashed border-slate-700 flex flex-col items-center justify-center cursor-pointer transition-colors hover:border-amber-500",
                      uploading && "pointer-events-none opacity-60"
                    )}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                      disabled={uploading}
                    />
                    {uploading ? (
                      <Loader2 className="h-6 w-6 text-amber-500 animate-spin" />
                    ) : (
                      <>
                        <Upload className="h-6 w-6 text-slate-500" />
                        <span className="text-xs text-slate-500 mt-1">
                          Upload
                        </span>
                      </>
                    )}
                  </label>
                )}
                <div className="text-slate-400 text-sm">
                  <p>Upload your organization's logo</p>
                  <p>Recommended: 200x200px, PNG or JPG</p>
                </div>
              </div>
            </div>

            {/* Name */}
            <div className="space-y-2">
              <Label className="text-slate-200">Organization Name</Label>
              <Input
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Your Organization Name"
                className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500"
              />
            </div>

            {/* Tagline */}
            <div className="space-y-2">
              <Label className="text-slate-200">Tagline</Label>
              <Input
                value={formData.tagline}
                onChange={(e) =>
                  setFormData({ ...formData, tagline: e.target.value })
                }
                placeholder="A short description of what you do"
                className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500"
              />
              <p className="text-slate-500 text-sm">
                e.g., "I host pop-ups, festivals, markets, or meetups."
              </p>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label className="text-slate-200">Description</Label>
              <Textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                placeholder="Tell people about your organization..."
                rows={4}
                className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500 resize-none"
              />
            </div>
          </div>

          {/* Contact Information */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Mail className="h-5 w-5 text-amber-500" />
              Contact Information
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="text-slate-200">Contact Email</Label>
                <Input
                  type="email"
                  value={formData.contact_email}
                  onChange={(e) =>
                    setFormData({ ...formData, contact_email: e.target.value })
                  }
                  placeholder="hello@example.com"
                  className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-200">Phone (Optional)</Label>
                <Input
                  type="tel"
                  value={formData.contact_phone}
                  onChange={(e) =>
                    setFormData({ ...formData, contact_phone: e.target.value })
                  }
                  placeholder="(555) 123-4567"
                  className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Social Links */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
            <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <Globe className="h-5 w-5 text-amber-500" />
              Links & Social Media
            </h2>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-slate-200">Website</Label>
                <Input
                  type="url"
                  value={formData.website_url}
                  onChange={(e) =>
                    setFormData({ ...formData, website_url: e.target.value })
                  }
                  placeholder="https://yourwebsite.com"
                  className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-200 flex items-center gap-2">
                  <Instagram className="h-4 w-4" />
                  Instagram
                </Label>
                <Input
                  type="url"
                  value={formData.instagram_url}
                  onChange={(e) =>
                    setFormData({ ...formData, instagram_url: e.target.value })
                  }
                  placeholder="https://instagram.com/yourhandle"
                  className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-200 flex items-center gap-2">
                  <Facebook className="h-4 w-4" />
                  Facebook
                </Label>
                <Input
                  type="url"
                  value={formData.facebook_url}
                  onChange={(e) =>
                    setFormData({ ...formData, facebook_url: e.target.value })
                  }
                  placeholder="https://facebook.com/yourpage"
                  className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          {/* Local Lane Hub Integration */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <Link2 className="h-5 w-5 text-amber-500" />
                Local Lane Hub Integration
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Configure your connection to Local Lane Hub for event synchronization
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-slate-200">Spoke ID</Label>
                <Input
                  value={hubSettings.spoke_id}
                  onChange={(e) =>
                    setHubSettings({ ...hubSettings, spoke_id: e.target.value })
                  }
                  placeholder="e.g., austin-creative-collective"
                  className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500 font-mono"
                />
                <p className="text-slate-500 text-xs">
                  Your unique identifier in Local Lane Hub
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-200">API Key</Label>
                <div className="relative">
                  <Input
                    type={showSecrets.api_key ? "text" : "password"}
                    value={hubSettings.api_key}
                    onChange={(e) =>
                      setHubSettings({ ...hubSettings, api_key: e.target.value })
                    }
                    placeholder="Enter your Local Lane API key"
                    className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500 font-mono pr-10"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowSecrets({
                        ...showSecrets,
                        api_key: !showSecrets.api_key,
                      })
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showSecrets.api_key ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="text-slate-500 text-xs">
                  Used to authenticate with Local Lane Hub API
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-slate-200">Webhook Secret</Label>
                <div className="relative">
                  <Input
                    type={showSecrets.webhook_secret ? "text" : "password"}
                    value={hubSettings.webhook_secret}
                    onChange={(e) =>
                      setHubSettings({
                        ...hubSettings,
                        webhook_secret: e.target.value,
                      })
                    }
                    placeholder="Enter your webhook secret"
                    className="bg-slate-800 border-slate-700 text-slate-100 focus:border-amber-500 font-mono pr-10"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowSecrets({
                        ...showSecrets,
                        webhook_secret: !showSecrets.webhook_secret,
                      })
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                  >
                    {showSecrets.webhook_secret ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <p className="text-slate-500 text-xs">
                  Used to verify webhook signatures from Local Lane Hub
                </p>
              </div>

              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg">
                <p className="text-amber-500 text-sm font-medium mb-1">
                  Important: Save as Environment Variables
                </p>
                <p className="text-slate-400 text-xs">
                  After entering these values, you need to set them as environment
                  variables in your Base44 dashboard under Settings → Environment
                  Variables with the keys: LOCAL_LANE_API_KEY, SPOKE_ID, and
                  SPOKE_WEBHOOK_SECRET.
                </p>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={updateMutation.isPending}
              className="bg-amber-500 hover:bg-amber-400 text-black font-bold py-3 px-8"
            >
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-5 w-5 mr-2" />
                  Save Settings
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}