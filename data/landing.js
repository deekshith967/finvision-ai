import {
  BarChart3,
  BellRing,
  CalendarClock,
  Mail,
  PenLine,
  PieChart,
  Receipt,
  Repeat,
  Sparkles,
  UserPlus,
  Wallet,
} from "lucide-react";

// Everything on the landing page describes features that exist in the code.
// Do not add usage numbers, ratings or testimonials unless they are real.

// Technologies the app is built with
export const techStackData = [
  "Next.js",
  "React",
  "PostgreSQL",
  "Prisma",
  "Google Gemini",
  "Clerk",
  "Inngest",
  "Resend",
];

// Features Data
export const featuresData = [
  {
    icon: <Receipt className="h-8 w-8 text-blue-600" />,
    title: "AI Receipt Scanner",
    description:
      "Upload or photograph a receipt and Google Gemini fills in the amount, date, description and category for you to review.",
  },
  {
    icon: <Wallet className="h-8 w-8 text-blue-600" />,
    title: "Multiple Accounts",
    description:
      "Keep current and savings accounts side by side, each with its own balance, and choose a default account.",
  },
  {
    icon: <BarChart3 className="h-8 w-8 text-blue-600" />,
    title: "Account Analytics",
    description:
      "Compare income and expenses per account over the last 7 days, 1, 3 or 6 months, or all time.",
  },
  {
    icon: <PieChart className="h-8 w-8 text-blue-600" />,
    title: "Monthly Budget",
    description:
      "Set a monthly budget and see how much of it you have spent, with a breakdown of expenses by category.",
  },
  {
    icon: <Repeat className="h-8 w-8 text-blue-600" />,
    title: "Recurring Transactions",
    description:
      "Mark rent, bills or salary as daily, weekly, monthly or yearly and they are added to your account automatically.",
  },
  {
    icon: <Sparkles className="h-8 w-8 text-blue-600" />,
    title: "Monthly AI Insights",
    description:
      "Get a monthly email with your income, spending by category and three AI-generated tips.",
  },
];

// How It Works Data
export const howItWorksData = [
  {
    icon: <UserPlus className="h-8 w-8 text-blue-600" />,
    title: "1. Set Up Your Accounts",
    description:
      "Sign up securely, then add your current and savings accounts with their opening balances.",
  },
  {
    icon: <PenLine className="h-8 w-8 text-blue-600" />,
    title: "2. Record Transactions",
    description:
      "Add income and expenses by hand, or scan a receipt and let AI fill in the details.",
  },
  {
    icon: <PieChart className="h-8 w-8 text-blue-600" />,
    title: "3. Stay on Top of Spending",
    description:
      "Track your budget, review charts for each account, and filter or search your full history.",
  },
];

// Automation Data: background jobs that run without user action
export const automationData = [
  {
    icon: <CalendarClock className="h-8 w-8 text-blue-600" />,
    title: "Daily",
    description:
      "Recurring transactions that are due are created and account balances are updated.",
  },
  {
    icon: <BellRing className="h-8 w-8 text-blue-600" />,
    title: "Every 6 hours",
    description:
      "Your spending is checked against your budget, and you are emailed once you pass 80% of it.",
  },
  {
    icon: <Mail className="h-8 w-8 text-blue-600" />,
    title: "Monthly",
    description:
      "A report of last month's income, expenses and AI-generated insights is sent to your inbox.",
  },
];
