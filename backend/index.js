const express = require("express");
const noteDao = require("./dao/note-dao");
const categoryDao = require("./dao/category-dao");

const app = express();
const port = 3000;

app.use(express.json());

// ─── Helper functions ──────────────────────────────────────────────────────────

function getUnsupportedKeys(dtoIn, allowedKeys) {
  return Object.keys(dtoIn).filter((key) => !allowedKeys.includes(key));
}

function hasValidationErrors(paramMap) {
  return Object.values(paramMap).some((map) => Object.keys(map).length > 0);
}

function validateRequiredString(dtoIn, key, paramMap) {
  if (dtoIn[key] === undefined || dtoIn[key] === null || dtoIn[key] === "") {
    paramMap.missingKeyMap[key] = "This key is required.";
    return;
  }
  if (typeof dtoIn[key] !== "string") {
    paramMap.invalidTypeKeyMap[key] = "This key must be a string.";
  }
}

function validateOptionalString(dtoIn, key, paramMap) {
  if (dtoIn[key] !== undefined && typeof dtoIn[key] !== "string") {
    paramMap.invalidTypeKeyMap[key] = "This key must be a string.";
  }
}

function sendUnsupportedKeys(res, command, unsupportedKeyList) {
  return res.status(400).json({
    code: `${command}/unsupportedKeys`,
    message: "DtoIn contains unsupported keys.",
    paramMap: { unsupportedKeyList }
  });
}

function sendInvalidDtoIn(res, command, paramMap) {
  return res.status(400).json({
    code: `${command}/invalidDtoIn`,
    message: "DtoIn is not valid.",
    paramMap
  });
}

// ─── Root ──────────────────────────────────────────────────────────────────────

app.get("/", (req, res) => {
  res.json({
    app: "Note Management Backend",
    commands: [
      "POST /category/create",
      "GET  /category/get/:id",
      "GET  /category/list",
      "PUT  /category/update/:id",
      "DELETE /category/delete/:id",
      "POST /note/create",
      "GET  /note/get/:id",
      "GET  /note/list",
      "PUT  /note/update/:id",
      "DELETE /note/delete/:id"
    ]
  });
});

// ─── CATEGORY CREATE ───────────────────────────────────────────────────────────
// POST /category/create
// Creates a new category.
//
// Algorithm:
//   1. Check for unsupported keys.
//   2. Validate required key: name. Color is optional.
//   3. Check for duplicate category name.
//   4. Create and return the new category.
//
// Errors: unsupportedKeys | invalidDtoIn | categoryNameDuplicate

app.post("/category/create", (req, res) => {
  const command = "category/create";
  const dtoIn = req.body;
  const allowedKeys = ["name", "color"];

  const unsupportedKeyList = getUnsupportedKeys(dtoIn, allowedKeys);
  if (unsupportedKeyList.length > 0) {
    return sendUnsupportedKeys(res, command, unsupportedKeyList);
  }

  const paramMap = {
    missingKeyMap: {},
    invalidTypeKeyMap: {},
    invalidValueKeyMap: {}
  };

  validateRequiredString(dtoIn, "name", paramMap);
  validateOptionalString(dtoIn, "color", paramMap);

  if (hasValidationErrors(paramMap)) {
    return sendInvalidDtoIn(res, command, paramMap);
  }

  const trimmedName = dtoIn.name.trim();
  const categoryDuplicate = categoryDao
    .list()
    .find((cat) => cat.name.toLowerCase() === trimmedName.toLowerCase());

  if (categoryDuplicate) {
    return res.status(409).json({
      code: "category/create/categoryNameDuplicate",
      message: "Category with this name already exists.",
      paramMap: { name: trimmedName }
    });
  }

  const dtoOut = categoryDao.create({ name: trimmedName, color: dtoIn.color });
  res.status(201).json(dtoOut);
});

// ─── CATEGORY GET ──────────────────────────────────────────────────────────────
// GET /category/get/:id
// Returns a category by id.
//
// Errors: categoryNotFound

app.get("/category/get/:id", (req, res) => {
  const category = categoryDao.get(req.params.id);

  if (!category) {
    return res.status(404).json({
      code: "category/get/categoryNotFound",
      message: "Category with the given id does not exist.",
      paramMap: { id: req.params.id }
    });
  }

  res.json(category);
});

// ─── CATEGORY LIST ─────────────────────────────────────────────────────────────
// GET /category/list
// Returns all categories.

app.get("/category/list", (req, res) => {
  res.json({ itemList: categoryDao.list() });
});

// ─── CATEGORY UPDATE ───────────────────────────────────────────────────────────
// PUT /category/update/:id
// Updates an existing category.
//
// Errors: unsupportedKeys | invalidDtoIn | categoryNotFound | categoryNameDuplicate

app.put("/category/update/:id", (req, res) => {
  const command = "category/update";
  const dtoIn = req.body;
  const allowedKeys = ["name", "color"];

  const unsupportedKeyList = getUnsupportedKeys(dtoIn, allowedKeys);
  if (unsupportedKeyList.length > 0) {
    return sendUnsupportedKeys(res, command, unsupportedKeyList);
  }

  const paramMap = {
    missingKeyMap: {},
    invalidTypeKeyMap: {},
    invalidValueKeyMap: {}
  };

  validateOptionalString(dtoIn, "name", paramMap);
  validateOptionalString(dtoIn, "color", paramMap);

  if (hasValidationErrors(paramMap)) {
    return sendInvalidDtoIn(res, command, paramMap);
  }

  const category = categoryDao.get(req.params.id);
  if (!category) {
    return res.status(404).json({
      code: "category/update/categoryNotFound",
      message: "Category with the given id does not exist.",
      paramMap: { id: req.params.id }
    });
  }

  if (dtoIn.name) {
    const trimmedName = dtoIn.name.trim();
    const categoryDuplicate = categoryDao
      .list()
      .find(
        (item) =>
          item.id !== req.params.id &&
          item.name.toLowerCase() === trimmedName.toLowerCase()
      );

    if (categoryDuplicate) {
      return res.status(409).json({
        code: "category/update/categoryNameDuplicate",
        message: "Category with this name already exists.",
        paramMap: { name: trimmedName }
      });
    }

    dtoIn.name = trimmedName;
  }

  const dtoOut = categoryDao.update(req.params.id, dtoIn);
  res.json(dtoOut);
});

// ─── CATEGORY DELETE ───────────────────────────────────────────────────────────
// DELETE /category/delete/:id
// Deletes an existing category. Fails if category still contains notes.
//
// Errors: categoryNotFound | categoryContainsNotes

app.delete("/category/delete/:id", (req, res) => {
  const category = categoryDao.get(req.params.id);
  if (!category) {
    return res.status(404).json({
      code: "category/delete/categoryNotFound",
      message: "Category with the given id does not exist.",
      paramMap: { id: req.params.id }
    });
  }

  const notesInCategory = noteDao.list({ categoryId: req.params.id });
  if (notesInCategory.length > 0) {
    return res.status(409).json({
      code: "category/delete/categoryContainsNotes",
      message: "Category cannot be deleted because it contains notes.",
      paramMap: { categoryId: req.params.id }
    });
  }

  const dtoOut = categoryDao.remove(req.params.id);
  res.json(dtoOut);
});

// ─── NOTE CREATE ───────────────────────────────────────────────────────────────
// POST /note/create
// Creates a new note and assigns it to an existing category.
//
// Algorithm:
//   1. Validate dtoIn.
//   2. Check unsupported keys.
//   3. Check required keys: title, content, categoryId.
//   4. Check status value — allowed: active, archived.
//   5. Load category by categoryId.
//   6. If category does not exist, return categoryNotFound.
//   7. Create new note. System generates id and createdAt.
//   8. Return properly filled dtoOut.
//
// Errors: unsupportedKeys | invalidDtoIn | categoryNotFound

app.post("/note/create", (req, res) => {
  const command = "note/create";
  const dtoIn = req.body;
  const allowedKeys = ["title", "content", "status", "categoryId"];

  const unsupportedKeyList = getUnsupportedKeys(dtoIn, allowedKeys);
  if (unsupportedKeyList.length > 0) {
    return sendUnsupportedKeys(res, command, unsupportedKeyList);
  }

  const paramMap = {
    missingKeyMap: {},
    invalidTypeKeyMap: {},
    invalidValueKeyMap: {}
  };

  validateRequiredString(dtoIn, "title", paramMap);
  validateRequiredString(dtoIn, "content", paramMap);
  validateRequiredString(dtoIn, "categoryId", paramMap);

  if (dtoIn.status !== undefined) {
    validateOptionalString(dtoIn, "status", paramMap);
    if (
      typeof dtoIn.status === "string" &&
      !["active", "archived"].includes(dtoIn.status)
    ) {
      paramMap.invalidValueKeyMap.status = "Status must be active or archived.";
    }
  }

  if (hasValidationErrors(paramMap)) {
    return sendInvalidDtoIn(res, command, paramMap);
  }

  const category = categoryDao.get(dtoIn.categoryId);
  if (!category) {
    return res.status(404).json({
      code: "note/create/categoryNotFound",
      message: "Category with the given id does not exist.",
      paramMap: { categoryId: dtoIn.categoryId }
    });
  }

  const dtoOut = noteDao.create(dtoIn);
  res.status(201).json(dtoOut);
});

// ─── NOTE GET ──────────────────────────────────────────────────────────────────
// GET /note/get/:id
// Returns a note by id.
//
// Errors: noteNotFound

app.get("/note/get/:id", (req, res) => {
  const note = noteDao.get(req.params.id);
  if (!note) {
    return res.status(404).json({
      code: "note/get/noteNotFound",
      message: "Note with the given id does not exist.",
      paramMap: { id: req.params.id }
    });
  }
  res.json(note);
});

// ─── NOTE LIST ─────────────────────────────────────────────────────────────────
// GET /note/list
// GET /note/list?categoryId=cat001
// Returns all notes or notes filtered by category.

app.get("/note/list", (req, res) => {
  const filter = {};
  if (req.query.categoryId) {
    filter.categoryId = req.query.categoryId;
  }
  res.json({ itemList: noteDao.list(filter) });
});

// ─── NOTE UPDATE ───────────────────────────────────────────────────────────────
// PUT /note/update/:id
// Updates an existing note.
//
// Errors: unsupportedKeys | invalidDtoIn | noteNotFound | categoryNotFound

app.put("/note/update/:id", (req, res) => {
  const command = "note/update";
  const dtoIn = req.body;
  const allowedKeys = ["title", "content", "status", "categoryId"];

  const unsupportedKeyList = getUnsupportedKeys(dtoIn, allowedKeys);
  if (unsupportedKeyList.length > 0) {
    return sendUnsupportedKeys(res, command, unsupportedKeyList);
  }

  const paramMap = {
    missingKeyMap: {},
    invalidTypeKeyMap: {},
    invalidValueKeyMap: {}
  };

  validateOptionalString(dtoIn, "title", paramMap);
  validateOptionalString(dtoIn, "content", paramMap);
  validateOptionalString(dtoIn, "categoryId", paramMap);

  if (dtoIn.status !== undefined) {
    validateOptionalString(dtoIn, "status", paramMap);
    if (
      typeof dtoIn.status === "string" &&
      !["active", "archived"].includes(dtoIn.status)
    ) {
      paramMap.invalidValueKeyMap.status = "Status must be active or archived.";
    }
  }

  if (hasValidationErrors(paramMap)) {
    return sendInvalidDtoIn(res, command, paramMap);
  }

  const note = noteDao.get(req.params.id);
  if (!note) {
    return res.status(404).json({
      code: "note/update/noteNotFound",
      message: "Note with the given id does not exist.",
      paramMap: { id: req.params.id }
    });
  }

  if (dtoIn.categoryId && !categoryDao.get(dtoIn.categoryId)) {
    return res.status(404).json({
      code: "note/update/categoryNotFound",
      message: "Category with the given id does not exist.",
      paramMap: { categoryId: dtoIn.categoryId }
    });
  }

  const dtoOut = noteDao.update(req.params.id, dtoIn);
  res.json(dtoOut);
});

// ─── NOTE DELETE ───────────────────────────────────────────────────────────────
// DELETE /note/delete/:id
// Deletes an existing note.
//
// Errors: noteNotFound

app.delete("/note/delete/:id", (req, res) => {
  const note = noteDao.get(req.params.id);
  if (!note) {
    return res.status(404).json({
      code: "note/delete/noteNotFound",
      message: "Note with the given id does not exist.",
      paramMap: { id: req.params.id }
    });
  }
  const dtoOut = noteDao.remove(req.params.id);
  res.json(dtoOut);
});

// ─── Start server ──────────────────────────────────────────────────────────────

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
