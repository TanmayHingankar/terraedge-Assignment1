import { useState } from "react";
import { useGetAgentLogs } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Search, Filter, ShieldAlert, AlertCircle, Info, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAgentWebSocket } from "@/hooks/use-websocket";

export function AgentLogs() {
  const [filter, setFilter] = useState('');
  const { data: historicalLogs, isLoading } = useGetAgentLogs({ limit: 100 });
  const { liveLogs } = useAgentWebSocket();

  // Combine live WS logs with historical API logs, deduplicate by ID
  const allLogs = [...liveLogs, ...(historicalLogs || [])].reduce((acc, current) => {
    const x = acc.find(item => item.id === current.id);
    if (!x) {
      return acc.concat([current]);
    } else {
      return acc;
    }
  }, [] as typeof liveLogs).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const filteredLogs = allLogs.filter(log => 
    log.message.toLowerCase().includes(filter.toLowerCase()) || 
    log.agentDisplayName.toLowerCase().includes(filter.toLowerCase()) ||
    (log.companyName && log.companyName.toLowerCase().includes(filter.toLowerCase()))
  );

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'error': return <ShieldAlert className="w-4 h-4 text-destructive" />;
      case 'warning': return <AlertCircle className="w-4 h-4 text-warning" />;
      case 'success': return <CheckCircle2 className="w-4 h-4 text-success" />;
      default: return <Info className="w-4 h-4 text-primary" />;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Agent Audit Logs</h1>
          <p className="text-muted-foreground mt-1">Real-time trace of all AI agent operations</p>
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search logs..." 
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="w-full bg-card border border-border rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:border-primary transition-colors"
            />
          </div>
          <button className="p-2 border border-border bg-card rounded-lg hover:bg-secondary transition-colors text-muted-foreground">
            <Filter className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-secondary/50 border-b border-border">
              <tr>
                <th className="px-6 py-4">Timestamp</th>
                <th className="px-6 py-4">Agent</th>
                <th className="px-6 py-4">Company</th>
                <th className="px-6 py-4">Action</th>
                <th className="px-6 py-4 w-1/3">Message</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && liveLogs.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-muted-foreground">Loading logs...</td></tr>
              ) : filteredLogs.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-muted-foreground">No logs found matching criteria.</td></tr>
              ) : (
                filteredLogs.map(log => (
                  <tr key={log.id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors group">
                    <td className="px-6 py-4 whitespace-nowrap text-muted-foreground font-mono text-xs">
                      {format(new Date(log.timestamp), 'MMM dd, HH:mm:ss.SSS')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {getSeverityIcon(log.severity)}
                        <span className="font-medium text-foreground">{log.agentDisplayName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-muted-foreground">{log.companyName || '-'}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="bg-secondary px-2.5 py-1 rounded text-xs font-medium tracking-wide">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "block truncate max-w-xl",
                        log.severity === 'error' ? "text-destructive font-medium" : "text-foreground"
                      )} title={log.message}>
                        {log.message}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
