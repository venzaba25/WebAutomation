import { useState } from "react";
import { useListLogs, getListLogsQueryKey, useClearLogs } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Trash2, AlertCircle } from "lucide-react";

export default function LogsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: logsResponse, isLoading } = useListLogs(
    { status: statusFilter !== "all" ? statusFilter : undefined },
    { query: { queryKey: getListLogsQueryKey({ status: statusFilter !== "all" ? statusFilter : undefined }) } }
  );

  const clearLogs = useClearLogs();

  const handleClearLogs = () => {
    if (confirm("Are you sure you want to clear all activity logs? This action cannot be undone.")) {
      clearLogs.mutate(undefined, {
        onSuccess: () => {
          toast({ title: "Logs cleared successfully" });
          queryClient.invalidateQueries({ queryKey: getListLogsQueryKey() });
        },
        onError: () => {
          toast({ title: "Failed to clear logs", variant: "destructive" });
        }
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-primary/20 text-primary border-primary/20">Success</Badge>;
      case 'reply_only':
        return <Badge variant="secondary" className="bg-muted text-muted-foreground">Reply Only</Badge>;
      case 'failed':
        return <Badge variant="destructive" className="bg-destructive/20 text-destructive border-destructive/20">Failed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-primary">Activity Logs</h2>
          <p className="text-muted-foreground">Monitor automated actions and troubleshoot issues.</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="w-48">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger data-testid="select-log-status">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="success">Success (Reply & DM)</SelectItem>
                <SelectItem value="reply_only">Reply Only</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button 
            variant="destructive" 
            className="bg-destructive/20 text-destructive hover:bg-destructive/30 border border-destructive/20"
            onClick={handleClearLogs}
            disabled={clearLogs.isPending || logsResponse?.logs.length === 0}
            data-testid="button-clear-logs"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Clear Logs
          </Button>
        </div>
      </div>

      <Card className="border-primary/20 bg-card/50">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>User</TableHead>
                <TableHead className="w-1/3">Comment</TableHead>
                <TableHead>Actions Taken</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-full" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                  </TableRow>
                ))
              ) : logsResponse?.logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                    No logs found matching your criteria.
                  </TableCell>
                </TableRow>
              ) : (
                logsResponse?.logs.map((log) => (
                  <TableRow key={log.id} className="hover:bg-muted/30">
                    <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                      {format(new Date(log.createdAt), 'MMM d, HH:mm:ss')}
                    </TableCell>
                    <TableCell className="font-medium">{log.userName}</TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <p className="text-sm line-clamp-2">{log.commentText}</p>
                        {log.errorMessage && (
                          <p className="text-xs text-destructive flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            {log.errorMessage}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {log.replySent && <span className="text-xs px-2 py-0.5 bg-primary/10 text-primary rounded border border-primary/20">Reply</span>}
                        {log.dmSent && <span className="text-xs px-2 py-0.5 bg-accent/20 text-accent-foreground rounded border border-accent/20">DM</span>}
                        {!log.replySent && !log.dmSent && <span className="text-xs text-muted-foreground">-</span>}
                      </div>
                    </TableCell>
                    <TableCell>{getStatusBadge(log.status)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          
          {logsResponse && logsResponse.total > logsResponse.logs.length && (
            <div className="p-4 text-center text-sm text-muted-foreground border-t border-border">
              Showing recent {logsResponse.logs.length} of {logsResponse.total} logs.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
