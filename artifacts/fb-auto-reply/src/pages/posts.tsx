import { useGetFacebookPosts, getGetFacebookPostsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Calendar, ExternalLink } from "lucide-react";
import { format } from "date-fns";

export default function PostsPage() {
  const { data: posts, isLoading } = useGetFacebookPosts({
    query: { queryKey: getGetFacebookPostsQueryKey() }
  });

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-primary">Facebook Posts</h2>
        <p className="text-muted-foreground">Recent posts from your connected page.</p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-48 w-full" />)}
        </div>
      ) : posts?.length === 0 ? (
        <Card className="border-dashed border-primary/20 bg-card/50">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <MessageSquare className="w-12 h-12 text-muted-foreground mb-4 opacity-20" />
            <h3 className="text-lg font-medium">No posts found</h3>
            <p className="text-sm text-muted-foreground mt-1">
              We couldn't find any recent posts on your connected page.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {posts?.map((post) => (
            <Card key={post.id} className="border-primary/20 flex flex-col hover:border-primary/50 transition-colors">
              <CardContent className="p-6 flex-1 flex flex-col">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4 mr-2" />
                    {format(new Date(post.createdTime), 'MMM d, yyyy h:mm a')}
                  </div>
                  {post.automationEnabled ? (
                    <Badge variant="default" className="bg-primary/20 text-primary hover:bg-primary/30 border-primary/20">Automated</Badge>
                  ) : (
                    <Badge variant="secondary" className="bg-muted text-muted-foreground">Standard</Badge>
                  )}
                </div>
                
                <p className="text-sm font-medium line-clamp-4 flex-1 mb-4">
                  {post.message || <span className="italic text-muted-foreground">No text content</span>}
                </p>

                <div className="flex items-center justify-between pt-4 border-t border-border mt-auto">
                  <div className="flex items-center text-sm text-muted-foreground">
                    <MessageSquare className="w-4 h-4 mr-2" />
                    {post.commentCount ?? 0} Comments
                  </div>
                  <a 
                    href={`https://facebook.com/${post.postId}`}
                    target="_blank"
                    rel="noopener noreferrer" 
                    className="text-primary hover:underline flex items-center text-sm"
                    data-testid={`link-post-${post.id}`}
                  >
                    View on FB
                    <ExternalLink className="w-3 h-3 ml-1" />
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
