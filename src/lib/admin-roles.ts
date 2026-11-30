import { connectDb } from "@/lib/db";
import {
  ADMIN_ROLES_DOC_ID,
  Admin,
  DEFAULT_ADMIN_ROLES,
  type IRoleDefinition,
} from "@/models/Admin";

export async function ensureAdminRolesDocument(): Promise<IRoleDefinition[]> {
  await connectDb();
  let doc = await Admin.findById(ADMIN_ROLES_DOC_ID);
  if (!doc) {
    doc = await Admin.create({
      _id: ADMIN_ROLES_DOC_ID,
      roles: DEFAULT_ADMIN_ROLES,
    });
  }
  return doc.roles;
}

export async function getAdminRoleDefinitions(): Promise<IRoleDefinition[]> {
  return ensureAdminRolesDocument();
}

export async function getFtAssignableSchoolRoles(): Promise<IRoleDefinition[]> {
  const roles = await ensureAdminRolesDocument();
  return roles.filter((r) => r.scope === "school" && r.ftCanAssign);
}