const STATUSES = ["open", "in_progress", "done"];
const PRIORITIES = ["low", "medium", "high"];

function isRealDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(value + "T00:00:00Z");
  return !isNaN(date) && date.toISOString().slice(0, 10) === value;
}

export function checkTask(body, { partial = false } = {}) {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return [{ field: "body", message: "body must be a JSON object" }];
  }

  const problems = [];
  const add = (field, message) => problems.push({ field, message });

  if (partial) {
    const known = ["title", "priority", "dueDate", "tags", "status"];
    if (!known.some((key) => body[key] !== undefined)) {
      return [{ field: "body", message: "send at least one field to change" }];
    }
  }

  if (body.title === undefined) {
    if (!partial) add("title", "title must be 3 to 100 characters");
  } else if (
    typeof body.title !== "string" ||
    body.title.trim().length < 3 ||
    body.title.trim().length > 100
  ) {
    add("title", "title must be 3 to 100 characters");
  }

  if (body.priority !== undefined && !PRIORITIES.includes(body.priority)) {
    add("priority", "priority must be low, medium or high");
  }

  if (
    body.dueDate !== undefined &&
    body.dueDate !== null &&
    !isRealDate(body.dueDate)
  ) {
    add("dueDate", "dueDate must be a real date like 2026-12-31");
  }

  if (body.tags !== undefined) {
    const ok =
      Array.isArray(body.tags) &&
      body.tags.length <= 5 &&
      body.tags.every(
        (t) =>
          typeof t === "string" && t.trim().length >= 1 && t.trim().length <= 20
      );
    if (!ok) {
      add("tags", "tags must be a list of up to 5 words, each 1 to 20 characters");
    }
  }

  if (partial && body.status !== undefined && !STATUSES.includes(body.status)) {
    add("status", "status must be open, in_progress or done");
  }

  return problems;
}

export function cleanTags(tags) {
  return [...new Set(tags.map((t) => t.trim().toLowerCase()))];
}