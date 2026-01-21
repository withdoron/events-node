import { useState } from "react";
import { useOrganizationTier } from "../components/hooks/useOrganizationTier";
import { LockedFeature } from "../components/ui/LockedFeature";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { 
  DollarSign, TrendingUp, Calendar, Download, 
  ArrowUpRight, ArrowDownRight, Info 
} from "lucide-react";
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, 
  CartesianGrid, Tooltip, ResponsiveContainer 
} from "recharts";

// Mock data - replace with real API calls
const mockRevenueData = [
  { month: "Jan", revenue: 850, payouts: 720 },
  { month: "Feb", revenue: 1240, payouts: 1054 },
  { month: "Mar", revenue: 980, payouts: 833 },
  { month: "Apr", revenue: 1450, payouts: 1232 },
  { month: "May", revenue: 1680, payouts: 1428 },
  { month: "Jun", revenue: 1920, payouts: 1632 },
];

const mockTransactions = [
  { id: 1, date: "2026-01-18", event: "Sunday Market", user: "Sarah Johnson", punches: 2, revenue: 1.70, payout: 1.70 },
  { id: 2, date: "2026-01-17", event: "Yoga in the Park", user: "Mike Chen", punches: 1, revenue: 0.85, payout: 0.85 },
  { id: 3, date: "2026-01-15", event: "Art Workshop", user: "Emma Davis", punches: 3, revenue: 2.55, payout: 2.55 },
  { id: 4, date: "2026-01-14", event: "Sunday Market", user: "John Smith", punches: 2, revenue: 1.70, payout: 1.70 },
  { id: 5, date: "2026-01-12", event: "Community Potluck", user: "Lisa Park", punches: 1, revenue: 0.85, payout: 0.85 },
];

export default function RevenueDashboard() {
  const { tier, hasFeature } = useOrganizationTier();
  const [timeRange, setTimeRange] = useState("6months");

  const hasAccess = hasFeature('revenue_dashboard');

  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-slate-950 p-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold text-slate-100 mb-6">Revenue Dashboard</h1>
          <LockedFeature requiredTier="community" featureName="Revenue Dashboard">
            <div className="h-[600px]" />
          </LockedFeature>
        </div>
      </div>
    );
  }

  const thisMonth = {
    total: 1240,
    hubCut: 186,
    yourEarnings: 1054,
    transactions: 24,
    nextPayout: "Friday, Jan 24, 2026",
    payoutAmount: 1054,
  };

  return (
    <div className="min-h-screen bg-slate-950 p-3 sm:p-6">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-100">Revenue Dashboard</h1>
            <p className="text-sm sm:text-base text-slate-400 mt-1">Track your Punch Pass earnings and payouts</p>
          </div>
          <Button
            className="bg-amber-500 hover:bg-amber-400 text-slate-900 font-medium hidden sm:flex"
          >
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="pb-2 sm:pb-3">
              <CardDescription className="text-xs sm:text-sm text-slate-400">This Month's Revenue</CardDescription>
              <CardTitle className="text-2xl sm:text-3xl text-slate-100">
                ${thisMonth.total.toFixed(2)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center text-emerald-500 text-xs sm:text-sm">
                <ArrowUpRight className="h-3 w-3 sm:h-4 sm:w-4 mr-1" />
                <span>+12% from last month</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="pb-2 sm:pb-3">
              <CardDescription className="text-xs sm:text-sm text-slate-400">Your Earnings (85%)</CardDescription>
              <CardTitle className="text-2xl sm:text-3xl text-amber-500">
                ${thisMonth.yourEarnings.toFixed(2)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-slate-500">
                Hub cut (15%): ${thisMonth.hubCut.toFixed(2)}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="pb-2 sm:pb-3">
              <CardDescription className="text-xs sm:text-sm text-slate-400">Transactions</CardDescription>
              <CardTitle className="text-2xl sm:text-3xl text-slate-100">
                {thisMonth.transactions}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs text-slate-400">
                Punch redemptions this month
              </div>
            </CardContent>
          </Card>

          <Card className="bg-slate-900 border-slate-800">
            <CardHeader className="pb-2 sm:pb-3">
              <CardDescription className="text-xs sm:text-sm text-slate-400">Next Payout</CardDescription>
              <CardTitle className="text-base sm:text-lg text-slate-100">
                <span className="text-xs sm:text-sm block">{thisMonth.nextPayout}</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-xs sm:text-sm font-medium text-emerald-500">
                ${thisMonth.payoutAmount.toFixed(2)}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="overview" className="space-y-3 sm:space-y-4">
          <TabsList className="bg-transparent border-0 grid w-full grid-cols-3 gap-2">
            <TabsTrigger value="overview" className="text-xs sm:text-sm bg-slate-800 hover:bg-slate-700 data-[state=active]:bg-amber-500 data-[state=active]:text-slate-900 data-[state=active]:hover:bg-amber-400 text-slate-300 rounded-lg">Overview</TabsTrigger>
            <TabsTrigger value="transactions" className="text-xs sm:text-sm bg-slate-800 hover:bg-slate-700 data-[state=active]:bg-amber-500 data-[state=active]:text-slate-900 data-[state=active]:hover:bg-amber-400 text-slate-300 rounded-lg">Transactions</TabsTrigger>
            <TabsTrigger value="payouts" className="text-xs sm:text-sm bg-slate-800 hover:bg-slate-700 data-[state=active]:bg-amber-500 data-[state=active]:text-slate-900 data-[state=active]:hover:bg-amber-400 text-slate-300 rounded-lg">Payouts</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-3 sm:space-y-4">
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
                  <CardTitle className="text-sm sm:text-base text-slate-100">Revenue Over Time</CardTitle>
                  <select
                    value={timeRange}
                    onChange={(e) => setTimeRange(e.target.value)}
                    className="bg-slate-800 border-slate-700 text-slate-300 text-xs sm:text-sm rounded-md px-2 sm:px-3 py-1"
                  >
                    <option value="3months">Last 3 months</option>
                    <option value="6months">Last 6 months</option>
                    <option value="12months">Last 12 months</option>
                  </select>
                </div>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={mockRevenueData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#1e293b', 
                        border: '1px solid #334155',
                        borderRadius: '8px'
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="revenue" 
                      stroke="#f59e0b" 
                      strokeWidth={2}
                      name="Total Revenue"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="payouts" 
                      stroke="#10b981" 
                      strokeWidth={2}
                      name="Your Earnings"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-sm sm:text-base text-slate-100">How Punch Pass Works</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-xs sm:text-sm text-slate-400">
                  <div className="flex items-start gap-2 sm:gap-3">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-amber-500 font-bold text-xs sm:text-sm">1</span>
                    </div>
                    <div>
                      <p className="text-slate-300 font-medium text-xs sm:text-sm">User buys Punch Pass on hub</p>
                      <p className="text-xs text-slate-500">Example: 20-pack for $20 (20 punches)</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 sm:gap-3">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-amber-500 font-bold text-xs sm:text-sm">2</span>
                    </div>
                    <div>
                      <p className="text-slate-300 font-medium text-xs sm:text-sm">You set punch cost per event</p>
                      <p className="text-xs text-slate-500">Standard events: 1 punch, Premium: 2-3 punches</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 sm:gap-3">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-amber-500 font-bold text-xs sm:text-sm">3</span>
                    </div>
                    <div>
                      <p className="text-slate-300 font-medium text-xs sm:text-sm">User attends your event</p>
                      <p className="text-xs text-slate-500">Punches deducted, you earn 85% payout</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 sm:gap-3">
                    <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-full bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-amber-500 font-bold text-xs sm:text-sm">4</span>
                    </div>
                    <div>
                      <p className="text-slate-300 font-medium text-xs sm:text-sm">Receive weekly payouts</p>
                      <p className="text-xs text-slate-500">Automatic transfers every Friday</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-slate-900 border-slate-800">
                <CardHeader>
                  <CardTitle className="text-sm sm:text-base text-slate-100">Payout Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  <div className="p-2 sm:p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                    <p className="text-xs sm:text-sm text-emerald-500 font-medium mb-1">Payment Schedule</p>
                    <p className="text-xs text-slate-400">Payouts processed every Friday via Stripe</p>
                  </div>
                  <div className="space-y-2 text-xs sm:text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Payout percentage:</span>
                      <span className="text-slate-300 font-medium">85%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Hub platform fee:</span>
                      <span className="text-slate-300 font-medium">15%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Minimum payout:</span>
                      <span className="text-slate-300 font-medium">$10.00</span>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    className="w-full border-slate-700 text-slate-300 hover:bg-slate-800 text-xs sm:text-sm"
                    onClick={() => window.open('https://hub.locallane.com/billing', '_blank')}
                  >
                    Manage Bank Account
                    <ArrowUpRight className="h-3 w-3 sm:h-4 sm:w-4 ml-2" />
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Transactions Tab */}
          <TabsContent value="transactions">
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-sm sm:text-base text-slate-100">Transaction History</CardTitle>
                <CardDescription className="text-xs sm:text-sm text-slate-400">
                  Recent Punch Pass redemptions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto -mx-6 sm:mx-0">
                  <table className="w-full text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-800">
                        <th className="text-left py-2 sm:py-3 px-3 sm:px-4 font-medium text-slate-400">Date</th>
                        <th className="text-left py-2 sm:py-3 px-3 sm:px-4 font-medium text-slate-400">Event</th>
                        <th className="text-left py-2 sm:py-3 px-3 sm:px-4 font-medium text-slate-400 hidden sm:table-cell">User</th>
                        <th className="text-right py-2 sm:py-3 px-3 sm:px-4 font-medium text-slate-400">Punches</th>
                        <th className="text-right py-2 sm:py-3 px-3 sm:px-4 font-medium text-slate-400 hidden sm:table-cell">Revenue</th>
                        <th className="text-right py-2 sm:py-3 px-3 sm:px-4 font-medium text-emerald-500">Payout</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mockTransactions.map((tx) => (
                        <tr key={tx.id} className="border-b border-slate-800 hover:bg-slate-800/50">
                          <td className="py-2 sm:py-3 px-3 sm:px-4 text-slate-300">{tx.date}</td>
                          <td className="py-2 sm:py-3 px-3 sm:px-4 text-slate-300">{tx.event}</td>
                          <td className="py-2 sm:py-3 px-3 sm:px-4 text-slate-400 hidden sm:table-cell">{tx.user}</td>
                          <td className="py-2 sm:py-3 px-3 sm:px-4 text-slate-300 text-right">{tx.punches}</td>
                          <td className="py-2 sm:py-3 px-3 sm:px-4 text-slate-300 text-right hidden sm:table-cell">${tx.revenue.toFixed(2)}</td>
                          <td className="py-2 sm:py-3 px-3 sm:px-4 text-emerald-500 font-medium text-right">
                            ${tx.payout.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Payouts Tab */}
          <TabsContent value="payouts">
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader>
                <CardTitle className="text-sm sm:text-base text-slate-100">Payout Schedule</CardTitle>
                <CardDescription className="text-xs sm:text-sm text-slate-400">
                  Upcoming and past payouts
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 sm:space-y-4">
                  <div className="p-3 sm:p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-2 mb-2">
                      <span className="text-xs sm:text-sm font-medium text-emerald-500">Next Payout</span>
                      <span className="text-xs text-slate-400">Friday, Jan 24, 2026</span>
                    </div>
                    <div className="text-xl sm:text-2xl font-bold text-slate-100">${thisMonth.payoutAmount.toFixed(2)}</div>
                    <p className="text-xs text-slate-500 mt-1">Based on {thisMonth.transactions} transactions this month</p>
                  </div>

                  <div className="space-y-2">
                    <h4 className="text-xs sm:text-sm font-medium text-slate-300">Past Payouts</h4>
                    {[
                      { date: "Jan 17, 2026", amount: 890.50 },
                      { date: "Jan 10, 2026", amount: 1120.75 },
                      { date: "Jan 3, 2026", amount: 945.25 },
                    ].map((payout, i) => (
                      <div key={i} className="flex items-center justify-between p-2 sm:p-3 bg-slate-800/50 rounded-lg">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-slate-500 flex-shrink-0" />
                          <span className="text-xs sm:text-sm text-slate-300">{payout.date}</span>
                        </div>
                        <span className="text-xs sm:text-sm font-medium text-slate-100">${payout.amount.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}