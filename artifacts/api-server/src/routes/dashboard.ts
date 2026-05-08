import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, tasksTable, projectsTable, projectMembersTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/dashboard/stats", requireAuth, async (req, res): Promise<void> => {
  const userId = req.auth!.userId;

  const memberProjects = await db
    .select({ projectId: projectMembersTable.projectId })
    .from(projectMembersTable)
    .where(eq(projectMembersTable.userId, userId));
  const ownedProjects = await db
    .select({ id: projectsTable.id })
    .from(projectsTable)
    .where(eq(projectsTable.ownerId, userId));

  const projectIds = [
    ...new Set([
      ...memberProjects.map((m) => m.projectId),
      ...ownedProjects.map((p) => p.id),
    ]),
  ];

  const totalProjects = projectIds.length;

  const myTasks = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.assigneeId, userId))
    .orderBy(tasksTable.createdAt);

  const totalTasks = myTasks.length;
  const tasksByStatus = {
    todo: myTasks.filter((t) => t.status === "todo").length,
    in_progress: myTasks.filter((t) => t.status === "in_progress").length,
    done: myTasks.filter((t) => t.status === "done").length,
  };
  const tasksByPriority = {
    low: myTasks.filter((t) => t.priority === "low").length,
    medium: myTasks.filter((t) => t.priority === "medium").length,
    high: myTasks.filter((t) => t.priority === "high").length,
  };

  const today = new Date().toISOString().split("T")[0]!;
  const overdueCount = myTasks.filter(
    (t) => t.dueDate && t.dueDate < today && t.status !== "done"
  ).length;

  const recentTasks = myTasks.slice(-5).reverse();

  const formattedRecent = await Promise.all(
    recentTasks.map(async (task) => {
      const [project] = await db
        .select({ name: projectsTable.name })
        .from(projectsTable)
        .where(eq(projectsTable.id, task.projectId));
      return {
        ...task,
        projectName: project?.name ?? "Unknown",
        assigneeName: null,
      };
    })
  );

  res.json({
    totalProjects,
    totalTasks,
    tasksByStatus,
    tasksByPriority,
    recentTasks: formattedRecent,
    overdueCount,
  });
});

export default router;
