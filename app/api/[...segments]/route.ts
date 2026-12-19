import { adminCategories, adminUsers } from "@/lib/admin-api";
import { adminOverview, dashboard, reports } from "@/lib/analytics-api";
import { authApi, profileApi } from "@/lib/auth-api";
import { db } from "@/lib/db";
import { fail, getUser, missing, respond } from "@/lib/server";
import {
  budgetApi,
  goalApi,
  notificationApi,
  transactionApi,
} from "@/lib/user-api";

type Context = { params: Promise<{ segments: string[] }> };
async function handler(request: Request, context: Context) {
  const { segments } = await context.params;
  const [resource, id, action, detail] = segments;
  const query = Object.fromEntries(new URL(request.url).searchParams);
  const get = request.method === "GET";
  const create =
    request.method === "POST" &&
    ((["transactions", "budgets", "goals"].includes(resource) && !id) ||
      (resource === "goals" && action === "contributions") ||
      (resource === "auth" && id === "register") ||
      (resource === "admin" && id === "categories" && !action));
  return respond(
    async () => {
      if (segments.length > 4) missing();
      if (resource === "auth" && id && !action) return authApi(request, id);
      const user = await getUser();
      if (!user) fail(401, "UNAUTHORIZED", "Vui lòng đăng nhập.");
      if (resource === "me" && !action) return profileApi(request, id, user);
      if (resource === "categories" && !id && get)
        return db.category.findMany({
          where: { isActive: true },
          orderBy: { name: "asc" },
        });
      if (resource === "transactions" && !action)
        return transactionApi(request, user.id, id, query);
      if (resource === "budgets" && !action)
        return budgetApi(request, user.id, id, query);
      if (resource === "goals" && !detail)
        return goalApi(request, user.id, id, action);
      if (resource === "notifications" && !action)
        return notificationApi(request, user.id, id);
      if (resource === "dashboard" && !id && get) return dashboard(user.id);
      if (resource === "reports" && (!id || id === "csv") && !action && get)
        return reports(user.id, query, id === "csv");
      if (resource === "admin") {
        if (user.role !== "ADMIN")
          fail(403, "FORBIDDEN", "Bạn cần quyền quản trị.");
        if (id === "overview" && !action && get) return adminOverview(query);
        if (id === "users")
          return adminUsers(request, user.id, query, action, detail);
        if (id === "categories" && !detail)
          return adminCategories(request, action);
      }
      return missing();
    },
    create ? 201 : 200,
  );
}
export { handler as GET, handler as POST, handler as PATCH, handler as DELETE };
