import { useGetConsolidatedReport, useGetIntercompanyReport } from "@workspace/api-client-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";
import { formatCurrency, formatNumber, cn } from "@/lib/utils";
import { Download, FileText, Share2 } from "lucide-react";

export function Reports() {
  const { data: consolidated, isLoading: loadingConsolidated } = useGetConsolidatedReport();
  const { data: intercompany, isLoading: loadingIc } = useGetIntercompanyReport();

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f43f5e'];

  const revenueData = Array.isArray(consolidated?.revenueByCompany)
    ? consolidated.revenueByCompany.map((item: any) => ({ name: item.company, value: item.revenue }))
    : [];

  const trendData = Array.isArray(consolidated?.monthlyTrend)
    ? consolidated.monthlyTrend.map((item: any) => ({
        month: item.month,
        revenue: item.revenue,
        ebitda: item.ebitda
      }))
    : [];

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Consolidated Reports</h1>
          <p className="text-muted-foreground mt-1">Aggregated financial views across the portfolio</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg bg-card hover:bg-secondary transition-colors text-sm font-medium">
            <Share2 className="w-4 h-4" /> Share
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors text-sm font-medium">
            <Download className="w-4 h-4" /> Export PDF
          </button>
        </div>
      </div>

      {loadingConsolidated ? (
        <div className="h-64 flex items-center justify-center text-muted-foreground">Generating reports...</div>
      ) : (
        <>
          {/* Top KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { label: "Total Revenue", value: formatCurrency(consolidated?.totalRevenue) },
              { label: "Total EBITDA", value: formatCurrency(consolidated?.totalEbitda) },
              { label: "Total Cash", value: formatCurrency(consolidated?.totalCash) },
              { label: "Total Debt", value: formatCurrency(consolidated?.totalDebt) }
            ].map((kpi, i) => (
              <div key={i} className="bg-card border border-border p-5 rounded-xl">
                <p className="text-sm text-muted-foreground mb-1">{kpi.label}</p>
                <p className="text-2xl font-bold font-mono">{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue by Company Pie Chart */}
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-bold mb-6">Revenue Contribution</h3>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={revenueData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {revenueData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(val: number) => formatCurrency(val)}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Monthly Trend Bar Chart */}
            <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-bold mb-6">Consolidated Trend (YTD)</h3>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v/1000000}M`} />
                    <Tooltip 
                      cursor={{ fill: 'hsl(var(--secondary))' }}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
                      formatter={(val: number) => formatCurrency(val)}
                    />
                    <Legend />
                    <Bar dataKey="revenue" name="Revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="ebitda" name="EBITDA" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Intercompany Report */}
          <div className="bg-card border border-border rounded-xl p-6 shadow-sm mt-6">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                Intercompany Eliminations
              </h3>
              <div className="text-right">
                <span className="text-sm text-muted-foreground block">Total Eliminated</span>
                <span className="font-mono font-bold text-success">{formatCurrency(intercompany?.totalEliminated)}</span>
              </div>
            </div>

            {loadingIc ? (
              <div className="py-8 text-center text-muted-foreground">Loading eliminations...</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
                    <tr>
                      <th className="px-4 py-3 rounded-tl-lg">Date</th>
                      <th className="px-4 py-3">Selling Entity</th>
                      <th className="px-4 py-3">Buying Entity</th>
                      <th className="px-4 py-3">Description</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3 text-center rounded-tr-lg">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {intercompany?.transactions.map(tx => (
                      <tr key={tx.id} className="border-b border-border/50 hover:bg-secondary/20 transition-colors">
                        <td className="px-4 py-3 font-mono text-muted-foreground">{tx.date}</td>
                        <td className="px-4 py-3 font-medium">{tx.sellingEntity}</td>
                        <td className="px-4 py-3 font-medium">{tx.buyingEntity}</td>
                        <td className="px-4 py-3 text-muted-foreground">{tx.description}</td>
                        <td className="px-4 py-3 text-right font-mono">{formatCurrency(tx.amount)}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={cn(
                            "px-2 py-1 rounded text-xs font-medium",
                            tx.eliminated ? "bg-success/20 text-success" : "bg-destructive/20 text-destructive"
                          )}>
                            {tx.eliminated ? "Eliminated" : "Pending"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
