import { Router } from "express";
import { db, save } from "../db.js";
import { HttpError } from "../errors.js";
import { validate } from "../middleware/validate.js";
import { requireKey } from "../middleware/requireKey.js";
import { checkProject } from "../validators/project.js";
import projectTasks from "./projectTasks.js";

const router = Router();

router.param("projectId", (req, res, next, id) => {
  req.project = db.projects.find((p) => p.id === Number(id));
  if (!req.project) throw new HttpError(404, "Project not found");
  next();
});

function nameTaken(name, exceptId) {
  return db.projects.some(
    (p) => p.id !== exceptId && p.name.toLowerCase() === name.toLowerCase()
  );
}

router.get("/", (req, res) => {
  res.json(db.projects);
});

router.post("/", validate(checkProject), async (req, res) => {
  const name = req.body.name.trim();
  if (nameTaken(name)) {
    throw new HttpError(409, "A project with this name already exists");
  }
  const project = {
    id: db.nextProjectId++,
    name,
    createdAt: new Date().toISOString(),
  };
  db.projects.push(project);
  await save();
  res.status(201).location(`/projects/${project.id}`).json(project);
});

router.get("/:projectId", (req, res) => {
  const taskCounts = { open: 0, in_progress: 0, done: 0 };
  for (const task of db.tasks) {
    if (task.projectId === req.project.id) taskCounts[task.status]++;
  }
  res.json({ ...req.project, taskCounts });
});

router.patch(
  "/:projectId",
  validate((body) => checkProject(body, { partial: true })),
  async (req, res) => {
    const name = req.body.name.trim();
    if (nameTaken(name, req.project.id)) {
      throw new HttpError(409, "A project with this name already exists");
    }
    req.project.name = name;
    await save();
    res.json(req.project);
  }
);

router.delete("/:projectId", requireKey, async (req, res) => {
  const count = db.tasks.filter((t) => t.projectId === req.project.id).length;
  if (count > 0 && req.query.force !== "true") {
    throw new HttpError(
      409,
      `Project still has ${count} tasks. Add ?force=true to delete them too`
    );
  }
  db.tasks = db.tasks.filter((t) => t.projectId !== req.project.id);
  db.projects = db.projects.filter((p) => p.id !== req.project.id);
  await save();
  res.status(204).end();
});

router.use("/:projectId/tasks", projectTasks);

export default router;