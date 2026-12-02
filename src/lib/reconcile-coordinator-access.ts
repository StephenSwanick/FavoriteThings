import mongoose from "mongoose";
import { emptySchoolRoleFlags } from "@/lib/role-keys";
import {
  normalizeSchoolRoleFlags,
  setSchoolRoleFlag,
} from "@/lib/school-role-flags";
import { mergeSchoolAccessBySchool } from "@/lib/school-access";
import { School } from "@/models/School";
import type { ISchoolAccess } from "@/models/User";

/**
 * Coordinator pills use `schoolAccess[].roles.coordinator`.
 * Authority for that flag: active rows on `schools.schoolCoordinators` linked by
 * `clerkUserId` or `workEmail`. Re-run on each Clerk sync (login / dashboard).
 */
export async function reconcileCoordinatorRolesFromSchoolRosters(params: {
  clerkUserId: string;
  email: string;
  userId: mongoose.Types.ObjectId;
  schoolAccess: ISchoolAccess[] | undefined;
}): Promise<ISchoolAccess[]> {
  const email = params.email.trim().toLowerCase();

  const schools = await School.find({
    schoolCoordinators: {
      $elemMatch: {
        status: "active",
        $or: [{ clerkUserId: params.clerkUserId }, { workEmail: email }],
      },
    },
  });

  const entitledSchoolIds = new Set<string>();
  const gradeKeysBySchoolId = new Map<string, string[]>();

  for (const school of schools) {
    const entry = school.schoolCoordinators?.find(
      (e) =>
        e.status === "active" &&
        (e.clerkUserId === params.clerkUserId ||
          e.workEmail.trim().toLowerCase() === email),
    );
    if (!entry) continue;

    const schoolId = String(school._id);
    entitledSchoolIds.add(schoolId);
    gradeKeysBySchoolId.set(schoolId, [...(entry.gradeCatalogKeys ?? [])]);

    let dirty = false;
    if (entry.clerkUserId !== params.clerkUserId) {
      entry.clerkUserId = params.clerkUserId;
      dirty = true;
    }
    if (entry.linkStatus !== "linked") {
      entry.linkStatus = "linked";
      dirty = true;
    }
    if (String(entry.linkedProfileId ?? "") !== String(params.userId)) {
      entry.linkedProfileId = params.userId;
      dirty = true;
    }
    if (dirty) {
      school.markModified("schoolCoordinators");
      await school.save();
    }
  }

  const list = mergeSchoolAccessBySchool(params.schoolAccess).map((a) => ({
    ...a,
    roles: normalizeSchoolRoleFlags(a.roles),
  }));

  for (const schoolId of entitledSchoolIds) {
    const index = list.findIndex((a) => String(a.schoolId) === schoolId);
    const gradeCatalogKeys = [...(gradeKeysBySchoolId.get(schoolId) ?? [])];
    if (index >= 0) {
      const existing = list[index]!;
      list[index] = {
        ...existing,
        status: "active",
        roles: setSchoolRoleFlag(existing.roles, "coordinator", true),
        gradeCatalogKeys,
      };
    } else {
      list.push({
        schoolId: new mongoose.Types.ObjectId(schoolId),
        status: "active",
        roles: { ...emptySchoolRoleFlags(), coordinator: true },
        gradeIds: [],
        gradeCatalogKeys,
      });
    }
  }

  for (let i = 0; i < list.length; i++) {
    const access = list[i]!;
    if (access.status !== "active") continue;
    const flags = normalizeSchoolRoleFlags(access.roles);
    if (!flags.coordinator) continue;
    const sid = String(access.schoolId);
    if (!entitledSchoolIds.has(sid)) {
      list[i] = {
        ...access,
        roles: setSchoolRoleFlag(flags, "coordinator", false),
        gradeCatalogKeys: [],
      };
    }
  }

  return list;
}