import { Schema, Types } from "mongoose";
import { registerModel } from "@/lib/register-model";
import type { SchoolRoleKey } from "@/lib/role-keys";

export type SchoolAccessStatus = "active" | "revoked";

export type ISchoolRoleFlags = Record<SchoolRoleKey, boolean>;

export interface ISchoolAccess {
  schoolId: Types.ObjectId;
  roles: ISchoolRoleFlags;
  status: SchoolAccessStatus;
  assignedBy?: string;
  assignedAt?: Date;
  /** @deprecated use gradeCatalogKeys */
  gradeIds?: Types.ObjectId[];
  /** Coordinator: grade teams from linked `schoolCoordinators` row. */
  gradeCatalogKeys?: string[];
}

export interface IPlatformRoleFlags {
  ft_admin: boolean;
}

export interface IUser {
  clerkUserId: string;
  email: string;
  name?: string;
  imageUrl?: string;
  lastSeenAt?: Date;
  /** Mirrored from FT_ADMIN_EMAIL on sync (API auth still uses env). */
  platformRoles?: IPlatformRoleFlags;
  schoolAccess?: ISchoolAccess[];
}

const schoolRoleFlagsSchema = new Schema<ISchoolRoleFlags>(
  {
    school_admin: { type: Boolean, default: false },
    coordinator: { type: Boolean, default: false },
    parent: { type: Boolean, default: false },
    recipient: { type: Boolean, default: false },
  },
  { _id: false },
);

const platformRoleFlagsSchema = new Schema<IPlatformRoleFlags>(
  {
    ft_admin: { type: Boolean, default: false },
  },
  { _id: false },
);

const schoolAccessSchema = new Schema<ISchoolAccess>(
  {
    schoolId: { type: Schema.Types.ObjectId, ref: "School", required: true },
    roles: { type: schoolRoleFlagsSchema, required: true },
    status: {
      type: String,
      enum: ["active", "revoked"],
      default: "active",
    },
    assignedBy: String,
    assignedAt: Date,
    gradeIds: [{ type: Schema.Types.ObjectId }],
    gradeCatalogKeys: { type: [String], default: undefined },
  },
  { _id: false },
);

const userSchema = new Schema<IUser>(
  {
    clerkUserId: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true, index: true },
    name: String,
    imageUrl: String,
    lastSeenAt: Date,
    platformRoles: { type: platformRoleFlagsSchema, default: () => ({ ft_admin: false }) },
    schoolAccess: { type: [schoolAccessSchema], default: [] },
  },
  { timestamps: true },
);

userSchema.index({ "schoolAccess.schoolId": 1 });

export const User = registerModel<IUser>("User", userSchema);