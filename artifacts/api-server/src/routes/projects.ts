import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, projectsTable, projectMembersTable, usersTable, tasksTable } from "@workspace/db";
import { CreateProjectBody, UpdateProjectBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

async function getProjectWithCounts(projectId: number) {
  const taskCountResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(tasksTable)
    .where(eq(tasksTable.projectId, projectId));
  const memberCountResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(projectMembersTable)
    .where(eq(projectMembersTable.projectId, projectId));
  return {
    taskCount: taskCountResult[0]?.count ?? 0,
    memberCount: memberCountResult[0]?.count ?? 0,
  };
}

router.get("/projects", requireAuth, async (req, res): Promise<void> => {
  const userId = req.auth!.userId;
  const memberProjects = await db
    .select({ projectId: projectMembersTable.projectId })
    .from(projectMembersTable)
    .where(eq(projectMembersTable.userId, userId));
  const projectIds = memberProjects.map((m) => m.projectId);

  const ownedProjects = await db
    .select({
      id: projectsTable.id,
      name: projectsTable.name,
      description: projectsTable.description,
      status: projectsTable.status,
      ownerId: projectsTable.ownerId,
      createdAt: projectsTable.createdAt,
      updatedAt: projectsTable.updatedAt,
      ownerName: usersTable.name,
    })
    .from(projectsTable)
    .innerJoin(usersTable, eq(projectsTable.ownerId, usersTable.id))
    .where(eq(projectsTable.ownerId, userId));

  const memberProjectDetails = await db
    .select({
      id: projectsTable.id,
      name: projectsTable.name,
      description: projectsTable.description,
      status: projectsTable.status,
      ownerId: projectsTable.ownerId,
      createdAt: projectsTable.createdAt,
      updatedAt: projectsTable.updatedAt,
      ownerName: usersTable.name,
    })
    .from(projectsTable)
    .innerJoin(usersTable, eq(projectsTable.ownerId, usersTable.id));

  const allProjects = [...ownedProjects];
  for (const p of memberProjectDetails) {
    if (projectIds.includes(p.id) && !allProjects.find((x) => x.id === p.id)) {
      allProjects.push(p);
    }
  }

  const results = await Promise.all(
    allProjects.map(async (p) => {
      const counts = await getProjectWithCounts(p.id);
      return { ...p, ...counts };
    })
  );

  res.json(results);
});

router.post("/projects", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const userId = req.auth!.userId;
  const [project] = await db
    .insert(projectsTable)
    .values({ ...parsed.data, ownerId: userId })
    .returning();

  await db.insert(projectMembersTable).values({
    projectId: project.id,
    userId,
    memberRole: "owner",
  });

  const [owner] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  res.status(201).json({
    ...project,
    ownerName: owner.name,
    taskCount: 0,
    memberCount: 1,
  });
});

router.get("/projects/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);

  const [row] = await db
    .select({
      id: projectsTable.id,
      name: projectsTable.name,
      description: projectsTable.description,
      status: projectsTable.status,
      ownerId: projectsTable.ownerId,
      createdAt: projectsTable.createdAt,
      updatedAt: projectsTable.updatedAt,
      ownerName: usersTable.name,
    })
    .from(projectsTable)
    .innerJoin(usersTable, eq(projectsTable.ownerId, usersTable.id))
    .where(eq(projectsTable.id, id));

  if (!row) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const counts = await getProjectWithCounts(id);
  const members = await db
    .select({
      userId: projectMembersTable.userId,
      projectId: projectMembersTable.projectId,
      memberRole: projectMembersTable.memberRole,
      joinedAt: projectMembersTable.joinedAt,
      name: usersTable.name,
      email: usersTable.email,
    })
    .from(projectMembersTable)
    .innerJoin(usersTable, eq(projectMembersTable.userId, usersTable.id))
    .where(eq(projectMembersTable.projectId, id));

  res.json({ ...row, ...counts, members });
});

router.patch("/projects/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const parsed = UpdateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [project] = await db
    .update(projectsTable)
    .set(parsed.data)
    .where(eq(projectsTable.id, id))
    .returning();

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const [owner] = await db.select().from(usersTable).where(eq(usersTable.id, project.ownerId));
  const counts = await getProjectWithCounts(id);
  res.json({ ...project, ownerName: owner.name, ...counts });
});

router.delete("/projects/:id", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const [project] = await db.delete(projectsTable).where(eq(projectsTable.id, id)).returning();
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  res.sendStatus(204);
});

router.post("/projects/:id/members", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(rawId, 10);
  const { userId, memberRole } = req.body as { userId?: unknown; memberRole?: unknown };
  if (typeof userId !== "number") {
    res.status(400).json({ error: "userId must be a number" });
    return;
  }
  const validRoles = ["manager", "member"] as const;
  type MemberRole = typeof validRoles[number];
  const resolvedRole: MemberRole =
    memberRole && validRoles.includes(memberRole as MemberRole)
      ? (memberRole as MemberRole)
      : "member";
  const [member] = await db
    .insert(projectMembersTable)
    .values({ projectId: id, userId, memberRole: resolvedRole })
    .returning();

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  res.status(201).json({
    ...member,
    name: user.name,
    email: user.email,
  });
});

router.delete("/projects/:id/members/:userId", requireAuth, async (req, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const rawUserId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const id = parseInt(rawId, 10);
  const userId = parseInt(rawUserId, 10);

  const [member] = await db
    .delete(projectMembersTable)
    .where(and(eq(projectMembersTable.projectId, id), eq(projectMembersTable.userId, userId)))
    .returning();

  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
