import { useGetStats, getGetStatsQueryKey, useUpdateSettings, getGetSettingsQueryKey, useGetSettings } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { MessageSquare, Send, Zap, AlertTriangle } from "lucide-react";
import { format } from "date-fns";

export default function DashboardPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: stats, isLoading: statsLoading } = useGetStats({
    query: { queryKey: getGetStatsQueryKey() }
  });

  const { data: settings, isLoading: settingsLoading } = useGetSettings({
    query: { queryKey: getGetSettingsQueryKey() }
  });

  const updateSettings = useUpdateSettings();

  const handleToggleAutomation = (enabled: boolean) => {
    updateSettings.mutate({ data: { automationEnabled: enabled } }, {
      onSuccess: () => {
        toast({ title: enabled ? "Automation Enabled" : "Automation Disabled" });
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
      },
      onError: () => {
        toast({ title: "Failed to update settings", variant: "destructive" });
      }
    });
  };

  if (statsLoading || settingsLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-primary">Dashboard</h2>
          <p className="text-muted-foreground">Command center for your Facebook automation.</p>
        </div>
        <div className="flex items-center space-x-2 bg-card p-3 rounded-lg border border-border shadow-sm">
          <Switch 
            id="master-toggle" 
            checked={settings?.automationEnabled ?? false}
            onCheckedChange={handleToggleAutomation}
            data-testid="toggle-master-automation"
            className="data-[state=checked]:bg-primary"
          />
          <Label htmlFor="master-toggle" className="font-semibold cursor-pointer">
            Master Automation
          </Label>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card/50 border-primary/20 hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Processed Comments</CardTitle>
            <MessageSquare className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats?.totalComments ?? 0}</div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 border-primary/20 hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">DMs Sent</CardTitle>
            <Send className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats?.totalDmsSent ?? 0}</div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 border-primary/20 hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active Rules</CardTitle>
            <Zap className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{stats?.activeRules ?? 0}</div>
          </CardContent>
        </Card>
        <Card className="bg-card/50 border-primary/20 hover:border-destructive/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Failed Requests</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-destructive">{stats?.failedRequests ?? 0}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
          <CardDescription>Latest automated actions across your pages.</CardDescription>
        </CardHeader>
        <CardContent>
          {stats?.recentActivity && stats.recentActivity.length > 0 ? (
            <div className="space-y-4">
              {stats.recentActivity.map((log) => (
                <div key={log.id} className="flex items-center justify-between p-4 border rounded-lg bg-background/50">
                  <div className="space-y-1">
                    <p className="text-sm font-medium leading-none">{log.userName}</p>
                    <p className="text-sm text-muted-foreground line-clamp-1">{log.commentText}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex gap-2">
                      {log.replySent && <span className="text-xs px-2 py-1 bg-primary/20 text-primary rounded-full">Reply</span>}
                      {log.dmSent && <span className="text-xs px-2 py-1 bg-primary/20 text-primary rounded-full">DM</span>}
                      {log.status === 'failed' && <span className="text-xs px-2 py-1 bg-destructive/20 text-destructive rounded-full">Failed</span>}
                    </div>
                    <div className="text-xs text-muted-foreground whitespace-nowrap">
                      {format(new Date(log.createdAt), 'MMM d, h:mm a')}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              No recent activity found. Make sure automation is enabled and rules are active.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
