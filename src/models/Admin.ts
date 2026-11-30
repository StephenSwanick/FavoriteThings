import { Schema } from "mongoose";
import { registerModel } from "@/lib/register-model";

export type RoleScope = "platform" | "school";

export interface IRoleDefinition {
  key: string;
  label: string;
  order: number;
  scope: RoleScope;
  /** FT Admin may assign this role at a school (e.g. school_admin). */
  ftCanAssign?: boolean;
}

export interface IAdminRolesDocument {
  _id: string;
  roles: IRoleDefinition[];
}

export const ADMIN_ROLES_DOC_ID = "roles";

export const DEFAULT_ADMIN_ROLES: IRoleDefinition[] = [
  {
    key: "ft_admin",
    label: "FT Admin",
    order: 1,
    scope: "platform",
    ftCanAssign: false,
  },
  {
    key: "school_admin",
    label: "School Admin",
    order: 2,
    scope: "school",
    ftCanAssign: true,
  },
  {
    key: "coordinator",
    label: "Grade Coordinator",
    order: 3,
    scope: "school",
    ftCanAssign: false,
  },
  {
    key: "parent",
    label: "Parent",
    order: 4,
    scope: "school",
    ftCanAssign: false,
  },
  {
    key: "recipient",
    label: "Recipient",
    order: 5,
    scope: "school",
    ftCanAssign: false,
  },
];

const roleDefinitionSchema = new Schema<IRoleDefinition>(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    order: { type: Number, required: true },
    scope: { type: String, enum: ["platform", "school"], required: true },
    ftCanAssign: { type: Boolean, default: false },
  },
  { _id: false },
);

const adminRolesSchema = new Schema<IAdminRolesDocument>(
  {
    _id: { type: String, required: true },
    roles: { type: [roleDefinitionSchema], required: true },
  },
  { collection: "admin", versionKey: false },
);

export const Admin = registerModel<IAdminRolesDocument>(
  "Admin",
  adminRolesSchema,
);