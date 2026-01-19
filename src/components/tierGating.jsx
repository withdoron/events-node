// Tier feature access control utilities

const TIER_FEATURES = {
  basic: [
    'event_creation',
    'event_editing',
    'event_syncing',
    'public_page',
    'rsvp_viewing',
    'basic_dashboard',
  ],
  community: [
    'event_creation',
    'event_editing',
    'event_syncing',
    'public_page',
    'rsvp_viewing',
    'basic_dashboard',
    'punch_pass',
    'multiple_tickets',
    'recurring_events',
    'revenue_dashboard',
    'network_membership',
    'accessibility_features',
  ],
  plus: [
    'event_creation',
    'event_editing',
    'event_syncing',
    'public_page',
    'rsvp_viewing',
    'basic_dashboard',
    'punch_pass',
    'multiple_tickets',
    'recurring_events',
    'revenue_dashboard',
    'network_membership',
    'accessibility_features',
    'advanced_analytics',
    'email_campaigns',
    'waitlist_management',
    'event_templates',
    'custom_tags',
    'api_access',
    'custom_branding',
  ],
  enterprise: [
    'event_creation',
    'event_editing',
    'event_syncing',
    'public_page',
    'rsvp_viewing',
    'basic_dashboard',
    'punch_pass',
    'multiple_tickets',
    'recurring_events',
    'revenue_dashboard',
    'network_membership',
    'accessibility_features',
    'advanced_analytics',
    'email_campaigns',
    'waitlist_management',
    'event_templates',
    'custom_tags',
    'api_access',
    'custom_branding',
    'multi_spoke',
    'bulk_operations',
    'white_label',
    'sla_guarantee',
  ],
};

export function hasFeatureAccess(tier, feature) {
  if (!tier || !feature) return false;
  return TIER_FEATURES[tier]?.includes(feature) || false;
}

export function getRequiredTier(feature) {
  for (const [tier, features] of Object.entries(TIER_FEATURES)) {
    if (features.includes(feature)) {
      return tier;
    }
  }
  return null;
}

export function getTierName(tier) {
  const names = {
    basic: 'Basic',
    community: 'Community',
    plus: 'Plus',
    enterprise: 'Enterprise',
  };
  return names[tier] || 'Unknown';
}

export function getTierPrice(tier) {
  const prices = {
    basic: '$29/month',
    community: '$79/month',
    plus: '$129/month',
    enterprise: 'Custom',
  };
  return prices[tier] || 'N/A';
}

export function checkFeatureAccess(tier, featureName) {
  if (!tier || !featureName) return false;
  
  const featureMap = {
    'punch_pass': ['community', 'plus', 'enterprise'],
    'recurring': ['community', 'plus', 'enterprise'],
    'multiple_tickets': ['community', 'plus', 'enterprise'],
    'revenue_dashboard': ['community', 'plus', 'enterprise'],
    'network_membership': ['community', 'plus', 'enterprise'],
    'accessibility_features': ['community', 'plus', 'enterprise'],
    'analytics': ['plus', 'enterprise'],
    'email_campaigns': ['plus', 'enterprise'],
    'waitlist': ['plus', 'enterprise'],
    'event_templates': ['plus', 'enterprise'],
    'custom_tags': ['plus', 'enterprise'],
    'api_access': ['plus', 'enterprise'],
    'custom_branding': ['plus', 'enterprise'],
  };
  
  return featureMap[featureName]?.includes(tier) || false;
}