import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useEffect } from "react";
import { useGetFacebookPage, getGetFacebookPageQueryKey } from "@workspace/api-client-react";

import ConnectPage from "@/pages/connect";
import DashboardPage from "@/pages/dashboard";
import RulesPage from "@/pages/rules";
import PostsPage from "@/pages/posts";
import LogsPage from "@/pages/logs";
import SettingsPage from "@/pages/settings";
import NotFound from "@/pages/not-found";
import { AppLayout } from "@/components/layout";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const [location, setLocation] = useLocation();
  const { data: page, isLoading, isError } = useGetFacebookPage({
    query: { queryKey: getGetFacebookPageQueryKey(), retry: false }
  });

  useEffect(() => {
    if (!isLoading && (isError || !page)) {
      setLocation("/");
    }
  }, [isLoading, isError, page, setLocation]);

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

  if (isError || !page) {
    return null; // Will redirect in useEffect
  }

  return (
    <AppLayout>
      <Component />
    </AppLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={ConnectPage} />
      <Route path="/dashboard"><ProtectedRoute component={DashboardPage} /></Route>
      <Route path="/rules"><ProtectedRoute component={RulesPage} /></Route>
      <Route path="/posts"><ProtectedRoute component={PostsPage} /></Route>
      <Route path="/logs"><ProtectedRoute component={LogsPage} /></Route>
      <Route path="/settings"><ProtectedRoute component={SettingsPage} /></Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
