import { Router } from "express";
import { db, save } from "../db.js";
import { HttpError } from "../errors.js";
import { validate } from "../middleware/validate.js";
import { requireKey } from "../middleware/requireKey.js";
import { checkTask, cleanTags } from "../validators/task.js";
import { addOverdue, listTasks } from "../lib/tasks.js";

const router = Router();

const MOVES = {
  open: ["in_progress"],
  in_progress: ["open", "done"],
  done: ["in_progress"],
};

router.param("taskId", (req, res, next, id) => {
  req.task = db.tasks.find((t) => t.id === Number(id));
  if (!req.task) throw new HttpError(404, "Task not found");
  next();
});

router.get("/", (req, res) => {
  res.json(listTasks(db.tasks, req.query));
});

router.get("/:taskId", (req, res) => {
  res.json(addOverdue(req.task));
});

router.patch(
  "/:taskId",
  validate((body) => checkTask(body, { partial: true })),
  async (req, res) => {
    const task = req.task;
    const body = req.body;

    if (body.status !== undefined && body.status !== task.status) {
      if (!MOVES[task.status].includes(body.status)) {
        throw new HttpError(
          409,
          `Cannot move a task from ${task.status} to ${body.status}`
        );
      }
    }

    if (body.title !== undefined) task.title = body.title.trim();
    if (body.priority !== undefined) task.priority = body.priority;
    if (body.dueDate !== undefined) task.dueDate = body.dueDate;
    if (body.tags !== undefined) task.tags = cleanTags(body.tags);

    if (body.status !== undefined && body.status !== task.status) {
      task.status = body.status;
      task.completedAt =
        body.status === "done" ? new Date().toISOString() : null;
    }

    task.updatedAt = new Date().toISOString();
    await save();
    res.json(addOverdue(task));
  }
);

router.delete("/:taskId", requireKey, async (req, res) => {
  db.tasks = db.tasks.filter((t) => t.id !== req.task.id);
  await save();
  res.status(204).end();
});

export default router;