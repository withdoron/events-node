import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { checkFeatureAccess } from "../tierGating";

export function useOrganizationTier() {
  const { data: organizations = [], isLoading } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => base44.entities.Organization.list(),
  });

  const organization = organizations[0];
  const tier = organization?.subscription_tier || 'basic';

  return {
    organization,
    tier,
    isLoading,
    hasFeature: (featureName) => checkFeatureAccess(tier, featureName),
    isBasic: tier === 'basic',
    isCommunity: tier === 'community',
    isPlus: tier === 'plus',
    isEnterprise: tier === 'enterprise',
  };
}