import mongoose, { type Model, type Schema } from "mongoose";

/** Re-register models in dev so schema changes (e.g. new paths) are not dropped on save. */
export function registerModel<T>(
  name: string,
  schema: Schema<T>,
): Model<T> {
  if (process.env.NODE_ENV !== "production" && mongoose.models[name]) {
    mongoose.deleteModel(name);
  }
  return mongoose.models[name] as Model<T> | undefined
    ? (mongoose.models[name] as Model<T>)
    : mongoose.model<T>(name, schema);
}