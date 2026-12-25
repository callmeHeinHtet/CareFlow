import type { NextRequest } from "next/server";
import { z } from "zod";
import { AuthorizationError, authorizationErrorResponse, authorizeRequest } from "../../../../server/auth/authorize";
import { Capability } from "../../../../server/auth/permissions";
import { getDb } from "../../../../server/db/client";
import { appErrorResponse } from "../../../../server/http/app-error";
import { dataResponse } from "../../../../server/http/json-response";
import { enforceSameOrigin, parseMutationJson } from "../../../../server/http/mutation-request";
import { searchPatientRecords } from "../../../../server/repositories/patient-search";

const searchSchema = z.object({
  query: z.string().trim().max(180).default(""),
  filter: z.enum(["all", "active", "priority", "discharged"]).default("all"),
  sort: z.enum(["name", "newest"]).default("name"),
  offset: z.number().int().min(0).max(2_147_483_647).default(0),
  limit: z.number().int().min(1).max(25).default(25),
}).strict();

// Keep typed names and phone numbers out of URLs and request logs.
export async function POST(request: NextRequest) {
  try {
    await authorizeRequest(request, Capability.PATIENT_READ);
    enforceSameOrigin(request);
    const input = await parseMutationJson(request, searchSchema);
    return dataResponse(await searchPatientRecords(getDb(), input));
  } catch (error) {
    if (error instanceof AuthorizationError) return authorizationErrorResponse(error);
    return appErrorResponse(error);
  }
}
