import { useState } from "react";
import { useRoute } from "wouter";
import { 
  useGetCompany, 
  useGetCompanyFinancials, 
  useGetCompanyVariances, 
  useGetCompanyIssues 
} from "@workspace/api-client-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ReferenceLine
} from "recharts";
import { 
  ArrowLeft, Building, AlertCircle, FileText, CheckCircle2, 
  TrendingDown, TrendingUp, Info
} from "lucide-react";
import { Link } from "wouter";
import { formatCurrency, formatPercent, cn } from "@/lib/utils";

export function CompanyDetail() {
  const [, params] = useRoute("/companies/:id");
  const companyId = params?.id || "";
  
  const [activeTab, setActiveTab] = useState<'is' | 'bs' | 'cf'>('is');

  const { data: company, isLoading: loadingCompany } = useGetCompany(companyId);
  const { data: financials, isLoading: loadingFinancials } = useGetCompanyFinancials(companyId);
  const { data: variances, isLoading: loadingVariances } = useGetCompanyVariances(companyId);
  const { data: issues, isLoading: loadingIssues } = useGetCompanyIssues(companyId);

  if (loadingCompany) return <div className="p-8 text-center text-muted-foreground">Loading company details...</div>;
  if (!company) return <div className="p-8 text-center text-destructive">Company not found.</div>;

  const renderFinancialChart = () => {
    if (!financials) return null;
    
    let chartData = [];
    if (activeTab === 'is') {
      chartData = [
        { name: 'Revenue', actual: financials.incomeStatement.revenue, budget: financials.incomeStatement.budgetRevenue },
        { name: 'COGS', actual: financials.incomeStatement.cogs, budget: financials.incomeStatement.budgetCogs },
        { name: 'Gross Profit', actual: financials.incomeStatement.grossProfit, budget: financials.incomeStatement.budgetGrossProfit },
        { name: 'OPEX', actual: financials.incomeStatement.operatingExpenses, budget: financials.incomeStatement.budgetOpex },
        { name: 'EBITDA', actual: financials.incomeStatement.ebitda, budget: financials.incomeStatement.budgetEbitda },
      ];
    } else if (activeTab === 'bs') {
       chartData = [
        { name: 'Assets', actual: financials.balanceSheet.totalAssets, budget: financials.balanceSheet.totalAssets * 0.95 },
        { name: 'Liabilities', actual: financials.balanceSheet.totalLiabilities, budget: financials.balanceSheet.totalLiabilities * 1.05 },
        { name: 'Equity', actual: financials.balanceSheet.equity, budget: financials.balanceSheet.equity },
      ];
    }

    return (
      <div className="h-[400px] w-full mt-6">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v/1000000}M`} />
            <Tooltip 
              cursor={{ fill: 'hsl(var(--secondary))' }}
              contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
              formatter={(value: number) => formatCurrency(value)}
            />
            <Legend wrapperStyle={{ paddingTop: '20px' }}/>
            <ReferenceLine y={0} stroke="hsl(var(--border))" />
            <Bar dataKey="budget" name="Budget" fill="hsl(var(--muted))" radius={[4, 4, 0, 0]} />
            <Bar dataKey="actual" name="Actual" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in pb-12">
      {/* Back nav */}
      <Link href="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors mb-2">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
      </Link>

      {/* Header */}
      <div className="bg-card border border-border rounded-2xl p-6 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 bg-secondary rounded-xl flex items-center justify-center shrink-0">
            <Building className="w-8 h-8 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">{company.name}</h1>
            <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
              <span>{company.industry}</span>
              <span>•</span>
              <span>Period: {company.currentPeriod}</span>
              <span>•</span>
              <span className={cn(
                "px-2.5 py-0.5 rounded-full text-xs font-medium border",
                company.status === 'green' ? "bg-success/10 text-success border-success/20" :
                company.status === 'yellow' ? "bg-warning/10 text-warning border-warning/20" :
                "bg-destructive/10 text-destructive border-destructive/20"
              )}>
                {company.status === 'green' ? 'On Track' : company.status === 'yellow' ? 'At Risk' : 'Delayed'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex gap-8">
          <div className="flex flex-col items-end">
            <span className="text-sm text-muted-foreground">Close Progress</span>
            <span className="text-3xl font-bold font-mono text-primary">{company.closeProgress}%</span>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-sm text-muted-foreground">Open Issues</span>
            <span className="text-3xl font-bold font-mono text-destructive">{company.issueCount}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Main Content Area (Charts & Variances) */}
        <div className="xl:col-span-2 space-y-6">
          
          {/* Financials Tabs */}
          <div className="bg-card border border-border rounded-xl shadow-sm p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-4">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                Financial Statements
              </h2>
              <div className="flex bg-secondary p-1 rounded-lg">
                {[
                  { id: 'is', label: 'Income Statement' },
                  { id: 'bs', label: 'Balance Sheet' },
                  { id: 'cf', label: 'Cash Flow' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={cn(
                      "px-4 py-1.5 rounded-md text-sm font-medium transition-all",
                      activeTab === tab.id ? "bg-background text-foreground shadow" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            
            {loadingFinancials ? (
              <div className="h-[400px] flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>
            ) : (
              renderFinancialChart()
            )}
          </div>

          {/* Variance Analysis */}
          <div className="bg-card border border-border rounded-xl shadow-sm p-6 overflow-hidden">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">AI Variance Analysis</h2>
              <span className="text-xs text-muted-foreground bg-secondary px-3 py-1 rounded-full">Generated by Variance Agent</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-muted-foreground uppercase bg-secondary/50">
                  <tr>
                    <th className="px-4 py-3 rounded-tl-lg">Account</th>
                    <th className="px-4 py-3 text-right">Actual</th>
                    <th className="px-4 py-3 text-right">Budget</th>
                    <th className="px-4 py-3 text-right">Variance</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 rounded-tr-lg">AI Commentary</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingVariances ? (
                    <tr><td colSpan={6} className="text-center py-8">Loading analysis...</td></tr>
                  ) : variances?.map((item, i) => (
                    <tr key={item.id} className="border-b border-border/50 hover:bg-secondary/20 transition-colors">
                      <td className="px-4 py-4 font-medium">{item.accountName}</td>
                      <td className="px-4 py-4 text-right font-mono">{formatCurrency(item.actual)}</td>
                      <td className="px-4 py-4 text-right font-mono text-muted-foreground">{formatCurrency(item.budget)}</td>
                      <td className="px-4 py-4 text-right">
                        <div className={cn(
                          "flex items-center justify-end gap-1 font-mono",
                          item.varianceAmount < 0 ? "text-destructive" : "text-success"
                        )}>
                          {item.varianceAmount < 0 ? <TrendingDown className="w-3 h-3" /> : <TrendingUp className="w-3 h-3" />}
                          {formatCurrency(Math.abs(item.varianceAmount))}
                        </div>
                        <div className="text-[10px] text-muted-foreground">{item.variancePct}%</div>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <span className={cn(
                          "px-2 py-1 rounded text-xs font-medium",
                          item.materiality === 'critical' ? "bg-destructive/20 text-destructive" :
                          item.materiality === 'high' ? "bg-warning/20 text-warning" :
                          "bg-secondary text-muted-foreground"
                        )}>
                          {item.materiality.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-4 py-4 max-w-[250px] truncate" title={item.commentary}>
                        {item.commentary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Sidebar (Issues & Audit) */}
        <div className="space-y-6">
          
          {/* Issue Tracker */}
          <div className="bg-card border border-border rounded-xl shadow-sm p-6">
            <h2 className="text-xl font-bold flex items-center gap-2 mb-6">
              <AlertCircle className="w-5 h-5 text-warning" />
              Active Issues
            </h2>
            
            <div className="space-y-4">
              {loadingIssues ? (
                <div className="text-center py-4">Loading issues...</div>
              ) : issues?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground flex flex-col items-center">
                  <CheckCircle2 className="w-12 h-12 text-success/50 mb-2" />
                  No open issues
                </div>
              ) : issues?.map(issue => (
                <div key={issue.id} className="p-4 rounded-lg bg-secondary/30 border border-border/50 hover:border-border transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <span className={cn(
                      "text-xs font-medium px-2 py-0.5 rounded",
                      issue.severity === 'critical' ? "bg-destructive text-destructive-foreground" :
                      issue.severity === 'high' ? "bg-warning text-warning-foreground" :
                      "bg-primary/20 text-primary"
                    )}>
                      {issue.type.replace('_', ' ').toUpperCase()}
                    </span>
                    <span className="text-xs text-muted-foreground font-mono">{formatCurrency(issue.estimatedAmount)}</span>
                  </div>
                  <p className="text-sm text-foreground mb-3">{issue.description}</p>
                  <div className="flex justify-between items-center text-xs">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Info className="w-3 h-3" /> Found by {issue.agentName}
                    </span>
                    <button className="text-primary hover:underline font-medium">Resolve</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Audit Trail Preview */}
          <div className="bg-card border border-border rounded-xl shadow-sm p-6">
            <h2 className="text-xl font-bold mb-6">Audit Trail</h2>
            <div className="relative border-l-2 border-secondary ml-3 space-y-6">
              {company.auditTrail?.slice(0, 5).map((log, i) => (
                <div key={i} className="relative pl-6">
                  <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-card border-2 border-primary" />
                  <p className="text-sm font-medium text-foreground">{log.action}</p>
                  <p className="text-xs text-muted-foreground mt-1">{log.message}</p>
                  <p className="text-[10px] text-muted-foreground mt-2 font-mono">{new Date(log.timestamp).toLocaleString()}</p>
                </div>
              ))}
            </div>
            <Link href="/agents" className="block text-center text-sm text-primary mt-6 hover:underline">
              View Full Logs
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}
