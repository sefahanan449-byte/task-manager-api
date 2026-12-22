export function checkProject(body, { partial = false } = {}) {
  const problems = [];

  if (typeof body !== "object" || Array.isArray(body)) {
    return [{ field: "body", message: "body must be a JSON object" }];
  }

  if (partial && body.name === undefined) {
    problems.push({
      field: "body",
      message: "send at least one field to change",
    });
    return problems;
  }

  if (typeof body.name !== "string") {
    problems.push({ field: "name", message: "name is required" });
  } else {
    const length = body.name.trim().length;
    if (length < 2 || length > 50) {
      problems.push({
        field: "name",
        message: "name must be 2 to 50 characters",
      });
    }
  }

  return problems;
}
