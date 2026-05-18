import { useState } from "react";
import {
  useListRules,
  getListRulesQueryKey,
  useCreateRule,
  useUpdateRule,
  useDeleteRule,
  useToggleRule,
  useSuggestReply,
  useGetFacebookPage,
  getGetFacebookPageQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Edit, Plus, MessageSquare, Sparkles, Loader2 } from "lucide-react";

import type { AutomationRule } from "@workspace/api-client-react";

const ruleSchema = z.object({
  name: z.string().min(1, "Name is required"),
  triggerType: z.enum(["all", "keyword"]),
  keyword: z.string().optional(),
  replyMessage: z.string().min(1, "Reply message is required"),
  dmMessage: z.string().optional(),
  sendDm: z.boolean().default(false),
});

export default function RulesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AutomationRule | null>(null);
  const [previewComment, setPreviewComment] = useState("");
  const [showPreviewInput, setShowPreviewInput] = useState(false);

  const { data: rules, isLoading } = useListRules({
    query: { queryKey: getListRulesQueryKey() },
  });

  const { data: page } = useGetFacebookPage({
    query: { queryKey: getGetFacebookPageQueryKey() },
  });

  const createRule = useCreateRule();
  const updateRule = useUpdateRule();
  const deleteRule = useDeleteRule();
  const toggleRule = useToggleRule();
  const suggestReply = useSuggestReply();

  const form = useForm<z.infer<typeof ruleSchema>>({
    resolver: zodResolver(ruleSchema),
    defaultValues: {
      name: "",
      triggerType: "all",
      keyword: "",
      replyMessage: "",
      dmMessage: "",
      sendDm: false,
    },
  });

  const openEditDialog = (rule: AutomationRule) => {
    setEditingRule(rule);
    form.reset({
      name: rule.name,
      triggerType: rule.triggerType,
      keyword: rule.keyword ?? "",
      replyMessage: rule.replyMessage,
      dmMessage: rule.dmMessage ?? "",
      sendDm: rule.sendDm ?? false,
    });
    setPreviewComment("");
    setShowPreviewInput(false);
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingRule(null);
    form.reset({
      name: "",
      triggerType: "all",
      keyword: "",
      replyMessage: "",
      dmMessage: "",
      sendDm: false,
    });
    setPreviewComment("");
    setShowPreviewInput(false);
    setIsDialogOpen(true);
  };

  const handleSuggestWithAI = () => {
    const values = form.getValues();
    const commentText = previewComment.trim() || (
      values.triggerType === "keyword" && values.keyword
        ? `I have a question about the ${values.keyword}`
        : "What is this about? Can you tell me more?"
    );

    suggestReply.mutate(
      {
        data: {
          commentText,
          triggerType: values.triggerType,
          keyword: values.keyword ?? null,
          pageName: page?.pageName ?? null,
          sendDm: values.sendDm,
        },
      },
      {
        onSuccess: (result) => {
          form.setValue("replyMessage", result.replyMessage);
          if (values.sendDm) {
            form.setValue("dmMessage", result.dmMessage);
          }
          toast({ title: "AI suggestions applied to the form" });
          setShowPreviewInput(false);
          setPreviewComment("");
        },
        onError: () => {
          toast({ title: "Failed to generate AI suggestion", variant: "destructive" });
        },
      },
    );
  };

  const onSubmit = (values: z.infer<typeof ruleSchema>) => {
    if (editingRule) {
      updateRule.mutate(
        { id: editingRule.id, data: values },
        {
          onSuccess: () => {
            toast({ title: "Rule updated successfully" });
            queryClient.invalidateQueries({ queryKey: getListRulesQueryKey() });
            setIsDialogOpen(false);
          },
          onError: () => toast({ title: "Failed to update rule", variant: "destructive" }),
        },
      );
    } else {
      createRule.mutate(
        { data: values },
        {
          onSuccess: () => {
            toast({ title: "Rule created successfully" });
            queryClient.invalidateQueries({ queryKey: getListRulesQueryKey() });
            setIsDialogOpen(false);
          },
          onError: () => toast({ title: "Failed to create rule", variant: "destructive" }),
        },
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this rule?")) {
      deleteRule.mutate(
        { id },
        {
          onSuccess: () => {
            toast({ title: "Rule deleted" });
            queryClient.invalidateQueries({ queryKey: getListRulesQueryKey() });
          },
          onError: () => toast({ title: "Failed to delete rule", variant: "destructive" }),
        },
      );
    }
  };

  const handleToggle = (id: number, enabled: boolean) => {
    toggleRule.mutate(
      { id, data: { enabled } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListRulesQueryKey() });
        },
        onError: () => toast({ title: "Failed to toggle rule", variant: "destructive" }),
      },
    );
  };

  const triggerType = form.watch("triggerType");
  const sendDm = form.watch("sendDm");

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-primary">Automation Rules</h2>
          <p className="text-muted-foreground">Manage how your page responds to comments.</p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog} data-testid="button-create-rule">
              <Plus className="w-4 h-4 mr-2" />
              Create Rule
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[620px] border-primary/20 max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingRule ? "Edit Rule" : "Create Automation Rule"}</DialogTitle>
              <DialogDescription>
                Define what triggers this rule and how it should respond.
              </DialogDescription>
            </DialogHeader>

            {/* AI Suggest Panel */}
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span className="text-sm font-semibold text-primary">AI Reply Suggestions</span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-xs text-muted-foreground"
                  onClick={() => setShowPreviewInput(!showPreviewInput)}
                  data-testid="button-toggle-preview"
                >
                  {showPreviewInput ? "Use default example" : "Use custom comment"}
                </Button>
              </div>

              {showPreviewInput && (
                <Input
                  placeholder="Enter a sample comment to base the suggestion on..."
                  value={previewComment}
                  onChange={(e) => setPreviewComment(e.target.value)}
                  data-testid="input-preview-comment"
                  className="text-sm"
                />
              )}

              <p className="text-xs text-muted-foreground">
                {showPreviewInput && previewComment
                  ? `AI will generate messages based on: "${previewComment}"`
                  : triggerType === "keyword" && form.watch("keyword")
                  ? `AI will generate messages for comments about "${form.watch("keyword")}"`
                  : "AI will generate general-purpose reply and DM templates"}
              </p>

              <Button
                type="button"
                size="sm"
                variant="outline"
                className="w-full border-primary/40 text-primary hover:bg-primary/10"
                onClick={handleSuggestWithAI}
                disabled={suggestReply.isPending}
                data-testid="button-suggest-ai"
              >
                {suggestReply.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Generating suggestions...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Suggest with AI
                  </>
                )}
              </Button>
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rule Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. Price Inquiry"
                          {...field}
                          data-testid="input-rule-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="triggerType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Trigger Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger data-testid="select-trigger-type">
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="all">All Comments</SelectItem>
                            <SelectItem value="keyword">Specific Keyword</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {triggerType === "keyword" && (
                    <FormField
                      control={form.control}
                      name="keyword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Keyword</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g. price"
                              {...field}
                              data-testid="input-keyword"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>

                <FormField
                  control={form.control}
                  name="replyMessage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Comment Reply</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Message to post as a reply to the comment..."
                          className="min-h-[90px] resize-none"
                          {...field}
                          data-testid="input-reply-message"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-4 rounded-lg border border-border p-4 bg-muted/10">
                  <FormField
                    control={form.control}
                    name="sendDm"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Send Messenger DM</FormLabel>
                          <p className="text-xs text-muted-foreground">
                            Send a private follow-up to first-time commenters only.
                          </p>
                        </div>
                        <FormControl>
                          <Switch
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            data-testid="toggle-send-dm"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  {sendDm && (
                    <FormField
                      control={form.control}
                      name="dmMessage"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>DM Template</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Private message to send via Messenger..."
                              className="min-h-[90px] resize-none"
                              {...field}
                              data-testid="input-dm-message"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createRule.isPending || updateRule.isPending}
                    data-testid="button-submit-rule"
                  >
                    {createRule.isPending || updateRule.isPending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : null}
                    {editingRule ? "Update Rule" : "Create Rule"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      ) : rules?.length === 0 ? (
        <Card className="border-dashed border-primary/20 bg-card/50">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <MessageSquare className="w-12 h-12 text-muted-foreground mb-4 opacity-20" />
            <h3 className="text-lg font-medium">No automation rules yet</h3>
            <p className="text-sm text-muted-foreground mt-1 mb-4">
              Create a rule to start automating your comment replies.
            </p>
            <Button
              onClick={openCreateDialog}
              variant="outline"
              className="border-primary/50 text-primary hover:bg-primary/10"
            >
              Create your first rule
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {rules?.map((rule) => (
            <Card
              key={rule.id}
              data-testid={`card-rule-${rule.id}`}
              className={`border-primary/20 transition-all ${rule.enabled ? "bg-card" : "bg-muted/30 opacity-70"}`}
            >
              <CardContent className="p-6">
                <div className="flex flex-col md:flex-row gap-4 justify-between md:items-center">
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-base">{rule.name}</h3>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                        {rule.triggerType === "all" ? "All Comments" : `Keyword: ${rule.keyword}`}
                      </span>
                      {rule.sendDm && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          + DM
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      <span className="font-medium text-foreground/70">Reply:</span>{" "}
                      {rule.replyMessage}
                    </p>
                    {rule.dmMessage && (
                      <p className="text-sm text-muted-foreground truncate">
                        <span className="font-medium text-foreground/70">DM:</span>{" "}
                        {rule.dmMessage}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={rule.enabled}
                        onCheckedChange={(c) => handleToggle(rule.id, c)}
                        data-testid={`toggle-rule-${rule.id}`}
                      />
                      <span className="text-sm font-medium w-7 text-muted-foreground">
                        {rule.enabled ? "On" : "Off"}
                      </span>
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditDialog(rule)}
                      data-testid={`edit-rule-${rule.id}`}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => handleDelete(rule.id)}
                      data-testid={`delete-rule-${rule.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
