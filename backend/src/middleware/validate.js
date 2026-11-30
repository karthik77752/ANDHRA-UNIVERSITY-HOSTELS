export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issues = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({
        error: issues[0]?.message || 'Please check your input and try again.',
        details: issues,
      });
    }
    req.validated = result.data;
    next();
  };
}
