import { useEffect } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { SiFacebook } from "react-icons/si";

import { useGetFacebookPage, getGetFacebookPageQueryKey, useConnectFacebookPage } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const connectSchema = z.object({
  pageId: z.string().min(1, "Page ID is required"),
  pageName: z.string().min(1, "Page Name is required"),
  pageAccessToken: z.string().min(1, "Page Access Token is required"),
});

export default function ConnectPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: page, isLoading } = useGetFacebookPage({
    query: { queryKey: getGetFacebookPageQueryKey(), retry: false }
  });

  useEffect(() => {
    if (page && !isLoading) {
      setLocation("/dashboard");
    }
  }, [page, isLoading, setLocation]);

  const form = useForm<z.infer<typeof connectSchema>>({
    resolver: zodResolver(connectSchema),
    defaultValues: {
      pageId: "",
      pageName: "",
      pageAccessToken: "",
    },
  });

  const connectMutation = useConnectFacebookPage();

  const onSubmit = (values: z.infer<typeof connectSchema>) => {
    connectMutation.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Successfully connected Facebook Page" });
        queryClient.invalidateQueries({ queryKey: getGetFacebookPageQueryKey() });
        setLocation("/dashboard");
      },
      onError: (error) => {
        toast({
          title: "Failed to connect",
          description: error instanceof Error ? error.message : "An error occurred",
          variant: "destructive",
        });
      }
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-primary/20" />
          <div className="h-4 w-32 bg-primary/20 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-background to-background" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-secondary via-background to-background" />
      
      <Card className="w-full max-w-md relative z-10 border-primary/20 bg-card/50 backdrop-blur-xl">
        <CardHeader className="space-y-4 text-center pb-8">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center ring-1 ring-primary/20 shadow-[0_0_20px_rgba(var(--primary),0.2)]">
            <SiFacebook className="w-8 h-8 text-primary" />
          </div>
          <div className="space-y-2">
            <CardTitle className="text-2xl font-bold tracking-tight">FB Auto Reply</CardTitle>
            <CardDescription className="text-base text-muted-foreground max-w-[280px] mx-auto">
              Automate your Facebook comments and Messenger responses with precision.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="pageName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Page Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Acme Corp" {...field} data-testid="input-page-name" className="bg-background/50" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="pageId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Page ID</FormLabel>
                    <FormControl>
                      <Input placeholder="1234567890" {...field} data-testid="input-page-id" className="bg-background/50" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="pageAccessToken"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Page Access Token</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="EAA..." {...field} data-testid="input-page-token" className="bg-background/50" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button 
                type="submit" 
                className="w-full" 
                disabled={connectMutation.isPending}
                data-testid="button-connect"
              >
                {connectMutation.isPending ? "Connecting..." : "Connect Page"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
