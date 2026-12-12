function readBodyFields(req, res, allowedFields, requiredFields, fieldTypes) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.status(400).json({
      error: 'Validation failed.',
      details: [{ field: 'body', message: 'A JSON object is required.' }]
    });
    return null;
  }

  const fields = Object.keys(body);
  const details = [];

  for (const field of fields) {
    if (!allowedFields.includes(field)) {
      details.push({ field, message: 'This field is not allowed.' });
    }
  }
  for (const field of requiredFields) {
    if (!Object.hasOwn(body, field)) {
      details.push({ field, message: 'This field is required.' });
    }
  }
  for (const [field, rule] of Object.entries(fieldTypes || {})) {
    if (Object.hasOwn(body, field) && !rule.validate(body[field])) {
      details.push({ field, message: rule.message });
    }
  }
  if (fields.length === 0) {
    details.push({ field: 'body', message: 'At least one field is required.' });
  }

  if (details.length) {
    res.status(400).json({
      error: 'Validation failed.',
      details
    });
    return null;
  }

  return body;
}

function parseId(value, res) {
  const text = String(value);
  const id = /^\d+$/.test(text) ? Number(text) : NaN;
  if (!Number.isSafeInteger(id) || id < 1) {
    res.status(400).json({ error: 'The ID must be a positive integer.' });
    return null;
  }

  return id;
}

function publicUser(user) {
  const result = user.toJSON();
  delete result.passwordHash;
  return result;
}

function canManageUser(req, res, id) {
  if (req.user.role !== 'admin' && req.user.id !== id) {
    res.status(403).json({ error: 'You may only manage your own account.' });
    return false;
  }

  return true;
}

module.exports = { readBodyFields, parseId, publicUser, canManageUser };
