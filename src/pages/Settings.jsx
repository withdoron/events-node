import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Upload, ExternalLink, CheckCircle2, Lock, 
  Crown, Zap, TrendingUp, Mail, Users 
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const TIER_CONFIG = {
  basic: {
    name: "Basic",
    price: "$29/month",
    color: "bg-slate-500",
    icon: CheckCircle2,
    features: [
      "Event creation & management",
      "Event syncing to Local Lane hub",
      "Public community page",
      "RSVP viewing (read-only)",
      "Basic dashboard",
      "Email support"
    ]
  },
  community: {
    name: "Community",
    price: "$79/month",
    color: "bg-amber-500",
    icon: Users,
    features: [
      "Everything in Basic, plus:",
      "Punch Pass System Access",
      "Network Membership Benefits",
      "Multiple Ticket Types",
      "Recurring Event Management",
      "Revenue Dashboard",
      "Accessibility Features",
      "Priority Support"
    ]
  },
  plus: {
    name: "Plus",
    price: "$129/month",
    color: "bg-purple-500",
    icon: Zap,
    features: [
      "Everything in Community, plus:",
      "Advanced Analytics",
      "Email Campaign Integration",
      "Waitlist Management",
      "Event Templates",
      "Custom Event Tags",
      "API Access",
      "Custom Branding",
      "Dedicated Support"
    ]
  },
  enterprise: {
    name: "Enterprise",
    price: "Custom",
    color: "bg-emerald-500",
    icon: Crown,
    features: [
      "Everything in Plus, plus:",
      "Multi-spoke management",
      "Bulk import/export",
      "White-label options",
      "SLA guarantee (99.9%)",
      "Dedicated account manager",
      "Custom integrations"
    ]
  }
};

export default function Settings() {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [showDevOverride, setShowDevOverride] = useState(false);
  const queryClient = useQueryClient();

  const { data: organizations = [], isLoading } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => base44.entities.Organization.list(),
  });

  const organization = organizations[0];

  useEffect(() => {
    if (organization) {
      setFormData({
        name: organization.name || "",
        description: organization.description || "",
        tagline: organization.tagline || "",
        contact_email: organization.contact_email || "",
        contact_phone: organization.contact_phone || "",
        website_url: organization.website_url || "",
        instagram_url: organization.instagram_url || "",
        facebook_url: organization.facebook_url || "",
      });
    }
  }, [organization]);

  const updateMutation = useMutation({
    mutationFn: (data) => {
      if (!organization?.id) {
        throw new Error('Organization ID not found');
      }
      console.log('Mutation running with data:', data, 'for org:', organization.id);
      return base44.entities.Organization.update(organization.id, data);
    },
    onSuccess: (updatedOrg, variables) => {
      console.log('Update successful:', updatedOrg, variables);
      queryClient.invalidateQueries({ queryKey: ['organizations'] });
      
      // Check if this was a tier override
      if (variables.subscription_tier) {
        toast.success(`🎉 Dev Mode: Switched to ${TIER_CONFIG[variables.subscription_tier].name} tier!`);
        // Force page reload to refresh navigation
        setTimeout(() => window.location.reload(), 500);
      } else {
        toast.success("Organization updated successfully");
        setIsEditing(false);
      }
    },
    onError: (error) => {
      console.error('Update failed:', error);
      toast.error("Failed to update organization: " + error.message);
    }
  });

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      updateMutation.mutate({ logo_url: result.file_url });
      toast.success("Logo uploaded successfully");
    } catch (error) {
      toast.error("Failed to upload logo");
    }
  };

  const handleSave = () => {
    updateMutation.mutate(formData);
  };

  const handleTierOverride = async (tier) => {
    if (!organization?.id) {
      toast.error("Organization not found");
      return;
    }
    
    console.log('Updating tier to:', tier, 'for org:', organization.id);
    updateMutation.mutate({ subscription_tier: tier });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-950">
        <div className="text-slate-400">Loading...</div>
      </div>
    );
  }

  const currentTier = organization?.subscription_tier || "basic";
  const tierConfig = TIER_CONFIG[currentTier];
  const TierIcon = tierConfig.icon;
  const isActive = organization?.subscription_status === "active";

  return (
    <div className="min-h-screen bg-slate-950 py-8 px-4">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-100">Settings</h1>
            <p className="text-slate-400 mt-1">Manage your organization profile and subscription</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDevOverride(!showDevOverride)}
            className="border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
          >
            🛠️ Dev Mode
          </Button>
        </div>

        {/* Dev Tier Override */}
        {showDevOverride && (
          <Card className="bg-purple-500/10 border-purple-500/30">
            <CardHeader>
              <CardTitle className="text-purple-400 text-lg">🛠️ Developer Tier Override</CardTitle>
              <CardDescription className="text-purple-300/70">
                Temporarily switch tiers to test features during development
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {Object.entries(TIER_CONFIG).map(([key, config]) => {
                  const Icon = config.icon;
                  const isCurrent = currentTier === key;
                  return (
                    <button
                      key={key}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        console.log('Button clicked for tier:', key);
                        handleTierOverride(key);
                      }}
                      disabled={updateMutation.isPending}
                      className={cn(
                        "p-3 rounded-lg border-2 transition-all text-left cursor-pointer hover:scale-105",
                        isCurrent
                          ? "border-purple-500 bg-purple-500/20"
                          : "border-slate-700 hover:border-purple-500/50 hover:bg-slate-800",
                        updateMutation.isPending && "opacity-50 cursor-not-allowed"
                      )}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Icon className="h-4 w-4 text-purple-400" />
                        <span className="font-semibold text-slate-200 text-sm">
                          {config.name}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">{config.price}</p>
                      {isCurrent && (
                        <Badge className="mt-2 bg-purple-500 text-white text-xs">Current</Badge>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-purple-300/60 mt-3">
                ⚠️ This change is saved to the database. Navigation and features will update immediately.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Subscription Status */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader>
            <CardTitle className="text-slate-100 flex items-center gap-2">
              <TierIcon className="h-5 w-5 text-amber-500" />
              Subscription Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start justify-between flex-wrap gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <Badge className={cn("text-white", tierConfig.color)}>
                    {tierConfig.name} Tier
                  </Badge>
                  {isActive ? (
                    <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/30">
                      ✅ Active
                    </Badge>
                  ) : (
                    <Badge className="bg-red-500/10 text-red-500 border-red-500/30">
                      ⚠️ {organization?.subscription_status || "Inactive"}
                    </Badge>
                  )}
                </div>
                <p className="text-2xl font-bold text-slate-100">{tierConfig.price}</p>
                {organization?.renewal_date && (
                  <p className="text-sm text-slate-400 mt-1">
                    Renewal Date: {new Date(organization.renewal_date).toLocaleDateString()}
                  </p>
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="border-slate-700 text-slate-300 hover:bg-slate-800"
                  onClick={() => window.open('https://hub.locallane.com/billing', '_blank')}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Manage Billing
                </Button>
              </div>
            </div>

            <Separator className="bg-slate-800" />

            {/* Features */}
            <div>
              <h4 className="text-sm font-semibold text-slate-300 mb-3">Active Features:</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {tierConfig.features.map((feature, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm text-slate-400">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                    {feature}
                  </div>
                ))}
              </div>
            </div>

            {/* Network Membership */}
            {organization?.network_membership?.networks?.length > 0 && (
              <>
                <Separator className="bg-slate-800" />
                <div>
                  <h4 className="text-sm font-semibold text-slate-300 mb-3">Network Membership:</h4>
                  <div className="flex flex-wrap gap-2">
                    {organization.network_membership.networks.map((network) => (
                      <Badge key={network} className="bg-amber-500/10 text-amber-500 border-amber-500/30">
                        🏆 {network}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-xs text-slate-500 mt-2">
                    Benefits: Marketing emails, Hub spotlight, Branding kit
                  </p>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Upgrade Options */}
        {currentTier !== "enterprise" && (
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader>
              <CardTitle className="text-slate-100 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-amber-500" />
                Upgrade Options
              </CardTitle>
              <CardDescription className="text-slate-400">
                Unlock more features with higher tiers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(TIER_CONFIG)
                .filter(([key]) => {
                  const tierOrder = ["basic", "community", "plus", "enterprise"];
                  return tierOrder.indexOf(key) > tierOrder.indexOf(currentTier);
                })
                .map(([key, config]) => {
                  const Icon = config.icon;
                  return (
                    <div key={key} className="p-4 bg-slate-800/50 border border-slate-700 rounded-lg">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Icon className="h-5 w-5 text-amber-500" />
                            <h4 className="font-semibold text-slate-100">{config.name} Tier</h4>
                            <Badge className={cn("text-white", config.color)}>
                              {config.price}
                            </Badge>
                          </div>
                          <ul className="space-y-1 text-sm text-slate-400">
                            {config.features.slice(0, 5).map((feature, index) => (
                              <li key={index} className="flex items-center gap-2">
                                <CheckCircle2 className="h-3 w-3 text-emerald-500 flex-shrink-0" />
                                {feature}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <Button
                          className="bg-amber-500 hover:bg-amber-400 text-black"
                          onClick={() => window.open(`https://hub.locallane.com/pricing?target=${key}`, '_blank')}
                        >
                          Upgrade
                        </Button>
                      </div>
                    </div>
                  );
                })}
            </CardContent>
          </Card>
        )}

        {/* Organization Profile */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-slate-100">Organization Profile</CardTitle>
              <CardDescription className="text-slate-400">
                Manage your public organization information
              </CardDescription>
            </div>
            <Button
              variant={isEditing ? "default" : "outline"}
              onClick={() => isEditing ? handleSave() : setIsEditing(true)}
              className={isEditing ? "bg-amber-500 hover:bg-amber-400 text-black" : "border-slate-700 text-slate-300"}
              disabled={updateMutation.isPending}
            >
              {isEditing ? "Save Changes" : "Edit Profile"}
            </Button>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Logo */}
            <div className="space-y-2">
              <Label className="text-slate-200">Organization Logo</Label>
              <div className="flex items-center gap-4">
                {organization?.logo_url ? (
                  <img
                    src={organization.logo_url}
                    alt="Organization logo"
                    className="h-20 w-20 rounded-lg object-cover border border-slate-700"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center">
                    <Upload className="h-8 w-8 text-slate-600" />
                  </div>
                )}
                <label className="cursor-pointer">
                  <Button variant="outline" className="border-slate-700 text-slate-300" asChild>
                    <span>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload New
                    </span>
                  </Button>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <p className="text-xs text-slate-500">Recommended: 200x200px, PNG or JPG</p>
            </div>

            <Separator className="bg-slate-800" />

            {/* Name */}
            <div className="space-y-2">
              <Label className="text-slate-200">Organization Name</Label>
              <Input
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                disabled={!isEditing}
                className="bg-slate-800 border-slate-700 text-slate-100 disabled:opacity-50"
              />
            </div>

            {/* Tagline */}
            <div className="space-y-2">
              <Label className="text-slate-200">Tagline</Label>
              <Input
                value={formData.tagline || ""}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                disabled={!isEditing}
                placeholder="A short, catchy tagline"
                className="bg-slate-800 border-slate-700 text-slate-100 disabled:opacity-50"
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label className="text-slate-200">Organization Bio</Label>
              <Textarea
                value={formData.description || ""}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                disabled={!isEditing}
                rows={4}
                placeholder="Tell people about your organization..."
                className="bg-slate-800 border-slate-700 text-slate-100 disabled:opacity-50 resize-none"
              />
            </div>

            <Separator className="bg-slate-800" />

            {/* Contact Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-slate-200">Contact Email</Label>
                <Input
                  type="email"
                  value={formData.contact_email || ""}
                  onChange={(e) => setFormData({ ...formData, contact_email: e.target.value })}
                  disabled={!isEditing}
                  placeholder="hello@example.com"
                  className="bg-slate-800 border-slate-700 text-slate-100 disabled:opacity-50"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-slate-200">Contact Phone</Label>
                <Input
                  type="tel"
                  value={formData.contact_phone || ""}
                  onChange={(e) => setFormData({ ...formData, contact_phone: e.target.value })}
                  disabled={!isEditing}
                  placeholder="(555) 123-4567"
                  className="bg-slate-800 border-slate-700 text-slate-100 disabled:opacity-50"
                />
              </div>
            </div>

            {/* Social Links */}
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-slate-200">Website URL</Label>
                <Input
                  type="url"
                  value={formData.website_url || ""}
                  onChange={(e) => setFormData({ ...formData, website_url: e.target.value })}
                  disabled={!isEditing}
                  placeholder="https://example.com"
                  className="bg-slate-800 border-slate-700 text-slate-100 disabled:opacity-50"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-slate-200">Instagram URL</Label>
                  <Input
                    type="url"
                    value={formData.instagram_url || ""}
                    onChange={(e) => setFormData({ ...formData, instagram_url: e.target.value })}
                    disabled={!isEditing}
                    placeholder="https://instagram.com/..."
                    className="bg-slate-800 border-slate-700 text-slate-100 disabled:opacity-50"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-slate-200">Facebook URL</Label>
                  <Input
                    type="url"
                    value={formData.facebook_url || ""}
                    onChange={(e) => setFormData({ ...formData, facebook_url: e.target.value })}
                    disabled={!isEditing}
                    placeholder="https://facebook.com/..."
                    className="bg-slate-800 border-slate-700 text-slate-100 disabled:opacity-50"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}