function readBodyFields(req, res, allowedFields, requiredFields) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    res.status(400).json({ error: 'A JSON object is required.' });
    return null;
  }

  const fields = Object.keys(body);
  const unknownFields = fields.filter((field) => !allowedFields.includes(field));
  const missingFields = requiredFields.filter((field) => !Object.hasOwn(body, field));

  if (unknownFields.length || missingFields.length || fields.length === 0) {
    res.status(400).json({
      error: 'The request contains missing or unsupported fields.',
      unknownFields,
      missingFields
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
