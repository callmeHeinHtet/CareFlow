"use server";

import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { findEligibleStaff } from "../../server/auth/invite-policy";
import { demoEmail, demoTokenPrefix, localDemoOrigin } from "../../server/auth/local-demo";
import { getDb } from "../../server/db/client";

export async function enterDemo() {
  const origin = localDemoOrigin();
  const request = await headers();
  if (!origin || request.get("origin") !== origin || request.get("host") !== new URL(origin).host) {
    notFound();
  }

  const db = getDb();
  const admin = await findEligibleStaff(db, demoEmail);
  if (admin?.staffProfile?.role !== "ADMIN") redirect("/sign-in?unavailable=1");

  const sessionToken = demoTokenPrefix + randomUUID();
  const expires = new Date(Date.now() + 12 * 60 * 60 * 1000);
  await db.user.update({
    where: { id: admin.id, status: admin.status, deletedAt: null },
    data: {
      status: "ACTIVE",
      lastLoginAt: new Date(),
      sessions: { create: { sessionToken, expires, absoluteExpiresAt: expires } },
    },
  });
  (await cookies()).set("authjs.session-token", sessionToken, {
    httpOnly: true, sameSite: "lax", path: "/", expires,
  });
  redirect("/");
}
