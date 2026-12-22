import { HttpError } from "../errors.js";

const STATUSES = ["open", "in_progress", "done"];
const PRIORITIES = ["low", "medium", "high"];
const SORT_FIELDS = ["createdAt", "dueDate", "priority"];
const RANK = { low: 1, medium: 2, high: 3 };

export function addOverdue(task) {
  const today = new Date().toISOString().slice(0, 10);
  const overdue =
    task.dueDate !== null && task.dueDate < today && task.status !== "done";
  return { ...task, overdue };
}

function checkQuery(query) {
  const problems = [];
  const add = (field, message) => problems.push({ field, message });

  if (query.status !== undefined && !STATUSES.includes(query.status)) {
    add("status", "status must be open, in_progress or done");
  }
  if (query.priority !== undefined && !PRIORITIES.includes(query.priority)) {
    add("priority", "priority must be low, medium or high");
  }
  if (query.overdue !== undefined && query.overdue !== "true") {
    add("overdue", "overdue can only be true");
  }
  if (query.tag !== undefined && typeof query.tag !== "string") {
    add("tag", "tag must be a single word");
  }
  if (query.q !== undefined && typeof query.q !== "string") {
    add("q", "q must be text");
  }
  if (query.sort !== undefined) {
    const field =
      typeof query.sort === "string" && query.sort.startsWith("-")
        ? query.sort.slice(1)
        : query.sort;
    if (!SORT_FIELDS.includes(field)) {
      add("sort", "sort must be createdAt, dueDate or priority (add - to reverse)");
    }
  }
  if (query.page !== undefined) {
    if (!/^\d+$/.test(query.page) || Number(query.page) < 1) {
      add("page", "page must be a whole number of 1 or more");
    }
  }
  if (query.limit !== undefined) {
    const n = Number(query.limit);
    if (!/^\d+$/.test(query.limit) || n < 1 || n > 50) {
      add("limit", "limit must be a whole number from 1 to 50");
    }
  }
  return problems;
}

export function listTasks(tasks, query) {
  const problems = checkQuery(query);
  if (problems.length > 0) {
    throw new HttpError(400, "Validation failed", problems);
  }

  let list = tasks.map(addOverdue);

  if (query.status) list = list.filter((t) => t.status === query.status);
  if (query.priority) list = list.filter((t) => t.priority === query.priority);
  if (query.tag) list = list.filter((t) => t.tags.includes(query.tag.toLowerCase()));
  if (query.overdue === "true") list = list.filter((t) => t.overdue === true);
  if (query.q) {
    const text = query.q.toLowerCase();
    list = list.filter((t) => t.title.toLowerCase().includes(text));
  }

  if (query.sort) {
    const desc = query.sort.startsWith("-");
    const field = desc ? query.sort.slice(1) : query.sort;

    list.sort((a, b) => {
      let x = a[field];
      let y = b[field];

      if (field === "priority") {
        x = RANK[a.priority];
        y = RANK[b.priority];
      }

      if (field === "dueDate") {
        if (x === null && y === null) return a.id - b.id;
        if (x === null) return 1;
        if (y === null) return -1;
      }

      if (x < y) return desc ? 1 : -1;
      if (x > y) return desc ? -1 : 1;
      return a.id - b.id;
    });
  }

  const page = query.page ? Number(query.page) : 1;
  const limit = query.limit ? Number(query.limit) : 10;
  const total = list.length;
  const totalPages = Math.ceil(total / limit);
  const data = list.slice((page - 1) * limit, page * limit);

  return { data, meta: { page, limit, total, totalPages } };
}