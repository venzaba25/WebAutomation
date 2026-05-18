import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";

import { 
  useGetFacebookPage, 
  getGetFacebookPageQueryKey, 
  useDisconnectFacebookPage, 
  useGetSettings, 
  getGetSettingsQueryKey, 
  useUpdateSettings 
} from "@workspace/api-client-react";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Copy, Facebook, Unplug } from "lucide-react";

const settingsSchema = z.object({
  automationEnabled: z.boolean(),
  commentReplyEnabled: z.boolean(),
  dmEnabled: z.boolean(),
  dmDelaySeconds: z.coerce.number().min(0).max(86400),
  enableLogging: z.boolean(),
  retryFailedRequests: z.boolean(),
  defaultReplyMessage: z.string().optional(),
  defaultDmMessage: z.string().optional(),
});

export default function SettingsPage() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: page, isLoading: pageLoading } = useGetFacebookPage({
    query: { queryKey: getGetFacebookPageQueryKey(), retry: false }
  });

  const { data: settings, isLoading: settingsLoading } = useGetSettings({
    query: { queryKey: getGetSettingsQueryKey() }
  });

  const disconnectMutation = useDisconnectFacebookPage();
  const updateSettingsMutation = useUpdateSettings();

  const form = useForm<z.infer<typeof settingsSchema>>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      automationEnabled: false,
      commentReplyEnabled: true,
      dmEnabled: false,
      dmDelaySeconds: 0,
      enableLogging: true,
      retryFailedRequests: true,
      defaultReplyMessage: "",
      defaultDmMessage: "",
    },
  });

  useEffect(() => {
    if (settings) {
      form.reset({
        automationEnabled: settings.automationEnabled,
        commentReplyEnabled: settings.commentReplyEnabled,
        dmEnabled: settings.dmEnabled,
        dmDelaySeconds: settings.dmDelaySeconds,
        enableLogging: settings.enableLogging,
        retryFailedRequests: settings.retryFailedRequests,
        defaultReplyMessage: settings.defaultReplyMessage || "",
        defaultDmMessage: settings.defaultDmMessage || "",
      });
    }
  }, [settings, form]);

  const onSave = (values: z.infer<typeof settingsSchema>) => {
    updateSettingsMutation.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Settings saved successfully" });
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
      },
      onError: () => {
        toast({ title: "Failed to save settings", variant: "destructive" });
      }
    });
  };

  const handleDisconnect = () => {
    if (confirm("Are you sure you want to disconnect this Facebook Page? All automations will stop.")) {
      disconnectMutation.mutate(undefined, {
        onSuccess: () => {
          toast({ title: "Facebook Page disconnected" });
          queryClient.invalidateQueries({ queryKey: getGetFacebookPageQueryKey() });
          setLocation("/");
        },
        onError: () => {
          toast({ title: "Failed to disconnect", variant: "destructive" });
        }
      });
    }
  };

  const handleCopyWebhook = () => {
    if (settings?.webhookVerifyToken) {
      navigator.clipboard.writeText(settings.webhookVerifyToken);
      toast({ title: "Webhook verify token copied to clipboard" });
    }
  };

  if (pageLoading || settingsLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-[200px] w-full" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-primary">Settings</h2>
        <p className="text-muted-foreground">Configure your application preferences and Facebook connection.</p>
      </div>

      <div className="grid gap-8">
        <Card className="border-primary/20 bg-card/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Facebook className="w-5 h-5 text-primary" />
              Connected Facebook Page
            </CardTitle>
            <CardDescription>
              Manage your connected Facebook page and webhook settings.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {page ? (
              <div className="flex items-center justify-between p-4 border rounded-lg bg-background">
                <div className="space-y-1">
                  <p className="font-semibold text-lg">{page.pageName}</p>
                  <p className="text-sm text-muted-foreground font-mono">ID: {page.pageId}</p>
                </div>
                <Button 
                  variant="destructive" 
                  onClick={handleDisconnect}
                  disabled={disconnectMutation.isPending}
                  data-testid="button-disconnect-page"
                  className="bg-destructive/20 text-destructive hover:bg-destructive/30 border border-destructive/20"
                >
                  <Unplug className="w-4 h-4 mr-2" />
                  Disconnect
                </Button>
              </div>
            ) : (
              <div className="text-center p-4 border border-dashed rounded-lg text-muted-foreground">
                No Facebook page connected.
              </div>
            )}

            <div className="space-y-3">
              <Label>Webhook Verify Token</Label>
              <div className="flex items-center gap-2">
                <Input 
                  readOnly 
                  value={settings?.webhookVerifyToken || "Loading..."} 
                  className="bg-muted font-mono"
                  data-testid="input-webhook-token"
                />
                <Button variant="secondary" onClick={handleCopyWebhook} data-testid="button-copy-webhook">
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Use this token when configuring your Facebook App Webhooks in the developer portal.
              </p>
            </div>
          </CardContent>
        </Card>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSave)} className="space-y-6">
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle>Automation Preferences</CardTitle>
                <CardDescription>
                  Configure global defaults and master switches for the automation engine.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                
                <div className="grid sm:grid-cols-2 gap-6 p-4 border rounded-lg bg-muted/20">
                  <FormField
                    control={form.control}
                    name="automationEnabled"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base font-semibold text-primary">Master Switch</FormLabel>
                          <FormDescription>
                            Enable or disable all automations instantly.
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="toggle-settings-automation"
                            className="data-[state=checked]:bg-primary"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="commentReplyEnabled"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Comment Replies</FormLabel>
                          <FormDescription>
                            Allow replying to comments globally.
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="toggle-comment-reply"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="dmEnabled"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Direct Messages</FormLabel>
                          <FormDescription>
                            Allow sending DMs globally.
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="toggle-dm-enabled"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="dmDelaySeconds"
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel>DM Delay (Seconds)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            {...field} 
                            data-testid="input-dm-delay" 
                            className="w-full sm:w-32"
                          />
                        </FormControl>
                        <FormDescription>Wait before sending a DM</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-4 pt-4 border-t">
                  <FormField
                    control={form.control}
                    name="defaultReplyMessage"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Default Catch-all Reply (Optional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Message to send when no specific rule matches..." 
                            className="min-h-[80px]"
                            {...field} 
                            data-testid="input-default-reply"
                          />
                        </FormControl>
                        <FormDescription>Sent to comments that don't trigger any keyword rules.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="defaultDmMessage"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Default Catch-all DM (Optional)</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Private message to send when no specific rule matches..." 
                            className="min-h-[80px]"
                            {...field} 
                            data-testid="input-default-dm"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-6 p-4 border rounded-lg bg-muted/20">
                  <FormField
                    control={form.control}
                    name="enableLogging"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Activity Logging</FormLabel>
                          <FormDescription>
                            Keep a history of processed actions.
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="toggle-enable-logging"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="retryFailedRequests"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Retry Failures</FormLabel>
                          <FormDescription>
                            Automatically retry failed API calls.
                          </FormDescription>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="toggle-retry-failed"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <div className="flex justify-end pt-4">
                  <Button 
                    type="submit" 
                    disabled={updateSettingsMutation.isPending || !form.formState.isDirty}
                    data-testid="button-save-settings"
                    className="w-full sm:w-auto min-w-[120px]"
                  >
                    {updateSettingsMutation.isPending ? "Saving..." : "Save Settings"}
                  </Button>
                </div>

              </CardContent>
            </Card>
          </form>
        </Form>
      </div>
    </div>
  );
}

// Ensure Label component is available (since we used it for webhook token without importing, let's fix that)
import { Label } from "@/components/ui/label";
