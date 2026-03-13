import { useState } from "react";
import { Link } from "wouter";
import { useGetCompanies, useGetWorkflowOverview, useGetAgentStatus, useTriggerWorkflow } from "@workspace/api-client-react";
import { useAgentWebSocket } from "@/hooks/use-websocket";
import { formatCurrency, formatPercent, formatNumber, cn } from "@/lib/utils";
import { AgentFeed } from "@/components/agent-feed";
import { 
  Building2, DollarSign, Activity, AlertTriangle, 
  ChevronRight, PlayCircle, Loader2, ServerCog, Database
} from "lucide-react";

export function Dashboard() {
  const { data: companies, isLoading: loadingCompanies } = useGetCompanies();
  const { data: overview, isLoading: loadingOverview } = useGetWorkflowOverview();
  const { data: agents, isLoading: loadingAgents } = useGetAgentStatus();
  const triggerMutation = useTriggerWorkflow();
  const { liveLogs, isConnected } = useAgentWebSocket();
  
  const [isTriggering, setIsTriggering] = useState(false);

  const handleTriggerClose = () => {
    setIsTriggering(true);
    triggerMutation.mutate({ data: { period: "2024-03" } }, {
      onSettled: () => setIsTriggering(false)
    });
  };

  const MetricCard = ({ title, value, subtitle, icon: Icon, trend }: any) => (
    <div className="bg-card rounded-xl p-6 border border-border shadow-sm relative overflow-hidden group hover:border-primary/50 transition-all duration-300">
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity transform translate-x-2 -translate-y-2 group-hover:scale-110">
        <Icon className="w-24 h-24" />
      </div>
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2.5 bg-secondary rounded-lg">
          <Icon className="w-5 h-5 text-primary" />
        </div>
        <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      </div>
      <div className="flex flex-col gap-1 relative z-10">
        <span className="text-3xl font-bold text-foreground font-numbers">{value}</span>
        <div className="flex items-center gap-2">
          {trend && (
            <span className={cn("text-xs font-medium", trend > 0 ? "text-success" : "text-destructive")}>
              {trend > 0 ? "+" : ""}{trend}%
            </span>
          )}
          <span className="text-xs text-muted-foreground">{subtitle}</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Month-End Close</h1>
          <p className="text-muted-foreground mt-1">Period: March 2024 • Autonomous Orchestration Active</p>
        </div>
        <button 
          onClick={handleTriggerClose}
          disabled={isTriggering}
          className={cn(
            "flex items-center gap-2 px-6 py-2.5 rounded-lg font-semibold text-sm transition-all duration-200",
            "bg-gradient-to-r from-primary to-blue-600 text-white shadow-lg shadow-primary/20",
            "hover:shadow-primary/40 hover:-translate-y-0.5 active:translate-y-0",
            "disabled:opacity-50 disabled:cursor-not-allowed"
          )}
        >
          {isTriggering ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
          {isTriggering ? "Initializing..." : "Trigger Full Close"}
        </button>
      </div>

      {/* Top Stats Row */}
      {loadingOverview ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-36 bg-secondary/50 rounded-xl animate-pulse"></div>)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard 
            title="Consolidated Revenue" 
            value={formatCurrency(overview?.totalRevenue)} 
            subtitle="Across 8 portfolios" 
            icon={DollarSign}
            trend={4.2}
          />
          <MetricCard 
            title="Consolidated EBITDA" 
            value={formatCurrency(overview?.totalEbitda)} 
            subtitle="Aggregated estimate" 
            icon={Activity}
            trend={1.8}
          />
          <MetricCard 
            title="Total Issues" 
            value={formatNumber(overview?.totalIssues)} 
            subtitle={`${overview?.criticalIssues || 0} critical requiring attention`} 
            icon={AlertTriangle}
          />
          <MetricCard 
            title="Overall Progress" 
            value={formatPercent(overview?.overallProgress)} 
            subtitle={`Est. completion: ${overview?.estimatedCompletionHours || 0} hrs`} 
            icon={Database}
          />
        </div>
      )}

      {/* Main Grid: Companies & Agents */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        
        {/* Left Column: Companies (2/3 width) */}
        <div className="xl:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Building2 className="w-5 h-5 text-muted-foreground" />
              Portfolio Entities
            </h2>
          </div>

          {loadingCompanies ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1,2,3,4].map(i => <div key={i} className="h-48 bg-secondary/50 rounded-xl animate-pulse"></div>)}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {companies?.map((company) => (
                <Link key={company.id} href={`/companies/${company.id}`}>
                  <div className="bg-card rounded-xl p-5 border border-border hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5 transition-all cursor-pointer group">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-bold text-foreground group-hover:text-primary transition-colors">{company.name}</h3>
                        <span className="text-xs text-muted-foreground">{company.industry}</span>
                      </div>
                      <div className={cn(
                        "w-3 h-3 rounded-full shadow-sm",
                        company.status === 'green' ? "bg-success shadow-success/50" : 
                        company.status === 'yellow' ? "bg-warning shadow-warning/50" : "bg-destructive shadow-destructive/50"
                      )} />
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Revenue</p>
                        <p className="font-mono text-sm font-semibold">{formatCurrency(company.revenue)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">EBITDA</p>
                        <p className="font-mono text-sm font-semibold">{formatCurrency(company.ebitda)}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Close Progress</span>
                        <span className="font-medium">{company.closeProgress}%</span>
                      </div>
                      <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full transition-all duration-1000 ease-out"
                          style={{ width: `${company.closeProgress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Agents & Feed (1/3 width) */}
        <div className="flex flex-col gap-6 h-[800px]">
          
          {/* Agent Status Panel */}
          <div className="bg-card border border-border rounded-xl shadow-sm flex flex-col h-1/2">
            <div className="p-4 border-b border-border flex items-center gap-2">
              <ServerCog className="w-5 h-5 text-primary" />
              <h3 className="font-semibold">AI Agent Cluster</h3>
            </div>
            <div className="p-2 overflow-y-auto flex-1 grid grid-cols-1 gap-2">
              {loadingAgents ? (
                <div className="p-4 text-center text-muted-foreground text-sm">Loading agents...</div>
              ) : (
                agents?.map(agent => (
                  <div key={agent.name} className="flex items-center justify-between p-3 rounded-lg hover:bg-secondary/30 transition-colors border border-transparent hover:border-border">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className={cn(
                          "w-2 h-2 rounded-full",
                          agent.status === 'running' ? "bg-primary animate-pulse" : 
                          agent.status === 'error' ? "bg-destructive" : "bg-muted-foreground"
                        )} />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{agent.displayName}</span>
                        <span className="text-[10px] text-muted-foreground truncate w-32">
                          {agent.currentCompany ? `Working on ${agent.currentCompany}` : agent.status}
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-mono bg-secondary px-2 py-1 rounded">
                      {agent.tasksCompleted}/{agent.tasksCompleted + agent.tasksPending}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Live Feed */}
          <div className="flex-1 min-h-0">
            <AgentFeed logs={liveLogs} isConnected={isConnected} />
          </div>

        </div>
      </div>
    </div>
  );
}
