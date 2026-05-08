import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, tasksTable, projectsTable, usersTable } from "@workspace/db";
import { CreateTaskBody, UpdateTaskBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

async function formatTask(task: typeof tasksTable.$inferSelect) {
  const [project] = await db
    .select({ name: projectsTable.name })
    .from(projectsTable)
    .where(eq(projectsTable.id, task.projectId));

  let assigneeName: string | null = null;
  if (task.assigneeId) {
    const [assignee] = await db
      .select({ name: usersTable.name })
      .from(usersTable)
      .where(eq(usersTable.id, task.assigneeId));
    assigneeName = assignee?.name ?? null;
  }

  return {
    ...task,
    projectName: project?.name ?? "Unknown",
    assigneeName,
  };
}

router.get("/projects/:id/tasks", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const tasks = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.projectId, id))
    .orderBy(tasksTable.createdAt);
  const formatted = await Promise.all(tasks.map(formatTask));
  res.json(formatted);
});

router.get("/tasks", requireAuth, async (req, res): Promise<void> => {
  const userId = req.auth!.userId;
  const tasks = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.assigneeId, userId))
    .orderBy(tasksTable.createdAt);
  const formatted = await Promise.all(tasks.map(formatTask));
  res.json(formatted);
});

router.post("/tasks", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const creatorId = req.auth!.userId;
  const [task] = await db
    .insert(tasksTable)
    .values({
      title: parsed.data.title,
      description: parsed.data.description,
      status: parsed.data.status ?? "todo",
      priority: parsed.data.priority ?? "medium",
      projectId: parsed.data.projectId,
      assigneeId: parsed.data.assigneeId ?? creatorId,
      dueDate: parsed.data.dueDate,
    })
    .returning();
  const formatted = await formatTask(task);
  res.status(201).json(formatted);
});

router.get("/tasks/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [task] = await db.select().from(tasksTable).where(eq(tasksTable.id, id));
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  res.json(await formatTask(task));
});

router.patch("/tasks/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const parsed = UpdateTaskBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [task] = await db
    .update(tasksTable)
    .set(parsed.data)
    .where(eq(tasksTable.id, id))
    .returning();
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  res.json(await formatTask(task));
});

router.delete("/tasks/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [task] = await db.delete(tasksTable).where(eq(tasksTable.id, id)).returning();
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
