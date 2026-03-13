import { useState } from "react";
import { Save, Bell, Shield, Cpu, Database } from "lucide-react";
import { cn } from "@/lib/utils";

export function Settings() {
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = () => {
    setIsSaving(true);
    setTimeout(() => setIsSaving(false), 1000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in pb-12">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Platform Settings</h1>
        <p className="text-muted-foreground mt-1">Configure AI agent behaviors and orchestration parameters</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Settings Navigation (Mock) */}
        <div className="space-y-1">
          <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg bg-primary/10 text-primary font-medium text-sm text-left">
            <Cpu className="w-4 h-4" /> Agent Parameters
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground font-medium text-sm text-left transition-colors">
            <Database className="w-4 h-4" /> Data Integrations
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground font-medium text-sm text-left transition-colors">
            <Bell className="w-4 h-4" /> Notifications
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground font-medium text-sm text-left transition-colors">
            <Shield className="w-4 h-4" /> Security
          </button>
        </div>

        {/* Settings Content */}
        <div className="md:col-span-3 space-y-6">
          
          <div className="bg-card border border-border rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4 border-b border-border pb-2">Variance Agent Thresholds</h2>
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground block">Materiality Threshold (%)</label>
                  <input 
                    type="number" 
                    defaultValue={5}
                    className="w-full bg-background border border-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all"
                  />
                  <p className="text-xs text-muted-foreground">Flag variances exceeding this percentage vs budget.</p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground block">Absolute Threshold ($)</label>
                  <input 
                    type="number" 
                    defaultValue={50000}
                    className="w-full bg-background border border-border rounded-lg px-4 py-2 text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all font-mono"
                  />
                  <p className="text-xs text-muted-foreground">Ignore variances below this absolute dollar amount.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-card border border-border rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold mb-4 border-b border-border pb-2">Orchestration Controls</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg border border-border/50">
                <div>
                  <h3 className="font-medium text-foreground">Autonomous Scheduling</h3>
                  <p className="text-sm text-muted-foreground">Allow Orchestrator Agent to automatically trigger close tasks at period end.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" defaultChecked className="sr-only peer" />
                  <div className="w-11 h-6 bg-secondary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>

              <div className="flex items-center justify-between p-4 bg-secondary/30 rounded-lg border border-border/50">
                <div>
                  <h3 className="font-medium text-foreground">Strict Intercompany Matching</h3>
                  <p className="text-sm text-muted-foreground">Require exact penny matches for eliminations before proceeding to consolidation.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" />
                  <div className="w-11 h-6 bg-secondary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button 
              onClick={handleSave}
              className={cn(
                "flex items-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground rounded-lg font-medium transition-all shadow-lg shadow-primary/20",
                "hover:bg-primary/90 hover:-translate-y-0.5 active:translate-y-0"
              )}
            >
              <Save className="w-4 h-4" />
              {isSaving ? "Saving..." : "Save Configuration"}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
