import React from "react";
import { useGetInsights, getGetInsightsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowUpRight, ArrowDownRight, TrendingUp, TrendingDown, Target, Zap, AlertCircle } from "lucide-react";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function InsightsPage() {
  const { data: insights, isLoading } = useGetInsights({ query: { queryKey: getGetInsightsQueryKey() } });

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div>
          <Skeleton className="h-10 w-48 mb-2" />
          <Skeleton className="h-5 w-72" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!insights) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh]">
        <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold">No insights available</h2>
        <p className="text-muted-foreground">Add more transactions to generate insights.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Financial Insights</h1>
        <p className="text-muted-foreground mt-2">Deeper analysis of your financial habits and trends.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="hover-elevate hover:border-primary/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Top Spending Category</CardTitle>
            <Target className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{insights.topSpendingCategory || "N/A"}</div>
            <p className="text-sm text-muted-foreground mt-1">
              {formatCurrency(insights.topSpendingAmount)} total
            </p>
          </CardContent>
        </Card>

        <Card className="hover-elevate hover:border-primary/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Savings Rate</CardTitle>
            <Zap className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{insights.savingsRate.toFixed(1)}%</div>
            <p className="text-sm text-muted-foreground mt-1">
              Income saved this period
            </p>
          </CardContent>
        </Card>

        <Card className="hover-elevate hover:border-primary/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Average Transaction</CardTitle>
            <ActivityIcon className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(insights.averageTransactionAmount)}</div>
            <p className="text-sm text-muted-foreground mt-1">
              Across all categories
            </p>
          </CardContent>
        </Card>

        <Card className="hover-elevate hover:border-primary/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">MoM Expense Change</CardTitle>
            {insights.monthOverMonthExpenseChange > 0 ? (
              <TrendingUp className="h-4 w-4 text-destructive" />
            ) : (
              <TrendingDown className="h-4 w-4 text-primary" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${insights.monthOverMonthExpenseChange > 0 ? 'text-destructive' : 'text-primary'}`}>
              {insights.monthOverMonthExpenseChange > 0 ? '+' : ''}{insights.monthOverMonthExpenseChange.toFixed(1)}%
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Compared to last month
            </p>
          </CardContent>
        </Card>

        <Card className="hover-elevate hover:border-primary/50 transition-all">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">MoM Income Change</CardTitle>
            {insights.monthOverMonthIncomeChange > 0 ? (
              <TrendingUp className="h-4 w-4 text-primary" />
            ) : (
              <TrendingDown className="h-4 w-4 text-destructive" />
            )}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${insights.monthOverMonthIncomeChange > 0 ? 'text-primary' : 'text-destructive'}`}>
              {insights.monthOverMonthIncomeChange > 0 ? '+' : ''}{insights.monthOverMonthIncomeChange.toFixed(1)}%
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Compared to last month
            </p>
          </CardContent>
        </Card>
      </div>

      {insights.biggestExpense && (
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="text-lg">Biggest Expense Impact</CardTitle>
            <CardDescription>The single largest transaction recorded</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between p-4 bg-background rounded-lg border">
              <div>
                <p className="font-semibold text-lg">{insights.biggestExpense.description}</p>
                <div className="flex gap-2 text-sm text-muted-foreground mt-1">
                  <span>{insights.biggestExpense.category}</span>
                  <span>•</span>
                  <span>{new Date(insights.biggestExpense.date).toLocaleDateString()}</span>
                </div>
              </div>
              <div className="text-xl font-bold text-destructive">
                -{formatCurrency(insights.biggestExpense.amount)}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ActivityIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  );
}
