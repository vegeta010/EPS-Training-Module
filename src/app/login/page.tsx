import React from "react";
import { LoginForm } from "@/components/auth/LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const demoEmployeeEnabled = process.env.ENABLE_DEMO_ACCOUNTS === "true";
  return <LoginForm demoEmployeeEnabled={demoEmployeeEnabled} />;
}
