import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { 
  Bot, AlertCircle, CheckCircle2, Info, ArrowRight,
  Activity, ShieldAlert, Zap
} from "lucide-react";
import type { AgentLog } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

interface AgentFeedProps {
  logs: AgentLog[];
  isConnected: boolean;
}

export function AgentFeed({ logs, isConnected }: AgentFeedProps) {
  const getSeverityConfig = (severity: string) => {
    switch (severity) {
      case 'error': return { icon: ShieldAlert, color: 'text-destructive', bg: 'bg-destructive/10' };
      case 'warning': return { icon: AlertCircle, color: 'text-warning', bg: 'bg-warning/10' };
      case 'success': return { icon: CheckCircle2, color: 'text-success', bg: 'bg-success/10' };
      default: return { icon: Info, color: 'text-primary', bg: 'bg-primary/10' };
    }
  };

  return (
    <div className="flex flex-col h-full bg-card border border-border rounded-xl shadow-lg overflow-hidden relative">
      <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-2">
          <Activity className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-foreground tracking-tight">Live Agent Activity</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            {isConnected && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            )}
            <span className={cn("relative inline-flex rounded-full h-2.5 w-2.5", isConnected ? "bg-emerald-500" : "bg-muted-foreground")}></span>
          </span>
          <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
            {isConnected ? "Connected" : "Reconnecting..."}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 relative">
        {/* Fading overlay at top for smooth visual entry */}
        <div className="absolute top-0 left-0 right-0 h-8 bg-gradient-to-b from-card to-transparent z-10 pointer-events-none"></div>
        
        {logs.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-muted-foreground">
            <Bot className="w-12 h-12 mb-3 opacity-20" />
            <p className="text-sm">Waiting for agent activity...</p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {logs.map((log) => {
              const config = getSeverityConfig(log.severity);
              const Icon = config.icon;
              
              return (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0, y: -20, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: 'auto' }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.3 }}
                  className={cn(
                    "flex gap-3 p-3 rounded-lg border",
                    "border-border/50 bg-secondary/20 hover:bg-secondary/40 transition-colors"
                  )}
                >
                  <div className={cn("shrink-0 mt-0.5 p-1.5 rounded-md", config.bg)}>
                    <Icon className={cn("w-4 h-4", config.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2 truncate">
                        <span className="text-sm font-semibold text-foreground">{log.agentDisplayName}</span>
                        {log.companyName && (
                          <>
                            <ArrowRight className="w-3 h-3 text-muted-foreground" />
                            <span className="text-xs font-medium text-muted-foreground truncate max-w-[120px]">{log.companyName}</span>
                          </>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground shrink-0 font-mono">
                        {format(new Date(log.timestamp), 'HH:mm:ss')}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed break-words">
                      {log.message}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
