// In-memory storage for notes.
// Data is stored in an array and is reset when the server restarts.
const notes = [];

/**
 * NoteDAO
 *
 * Data Access Object for Note entities.
 *
 * DAO Method List:
 * | Name                            | Description                                          |
 * |---------------------------------|------------------------------------------------------|
 * | create(dtoIn) → uuObject        | Creates a new note object                            |
 * | get(id) → uuObject              | Returns note object based on note id                 |
 * | list(filter) → uuObjectList     | Returns notes, optionally filtered by categoryId     |
 * | update(id, dtoIn) → uuObject    | Updates note object                                  |
 * | remove(id) → uuObject           | Deletes note object                                  |
 */

function generateId() {
  return "note" + Date.now() + Math.random().toString(36).substring(2, 7);
}

/**
 * create(dtoIn) → uuObject
 * Creates a new note object in the in-memory store.
 * System generates id and createdAt automatically.
 * @param {{ title: string, content: string, status?: string, categoryId: string }} dtoIn
 * @returns {Object} Created note
 */
function create(dtoIn) {
  const note = {
    id: generateId(),
    title: dtoIn.title,
    content: dtoIn.content,
    status: dtoIn.status || "active",
    categoryId: dtoIn.categoryId,
    createdAt: new Date().toISOString()
  };
  notes.push(note);
  return note;
}

/**
 * get(id) → uuObject
 * Returns a note object based on note id.
 * @param {string} id
 * @returns {Object|undefined}
 */
function get(id) {
  return notes.find((note) => note.id === id);
}

/**
 * list(filter) → uuObjectList
 * Returns all notes. If filter.categoryId is provided, only notes from that category are returned.
 * @param {{ categoryId?: string }} filter
 * @returns {Array}
 */
function list(filter = {}) {
  if (filter.categoryId) {
    return notes.filter((note) => note.categoryId === filter.categoryId);
  }
  return notes;
}

/**
 * update(id, dtoIn) → uuObject
 * Updates a note object by id. Does not overwrite id or createdAt.
 * @param {string} id
 * @param {Object} dtoIn
 * @returns {Object|null}
 */
function update(id, dtoIn) {
  const index = notes.findIndex((note) => note.id === id);
  if (index === -1) return null;
  notes[index] = {
    ...notes[index],
    ...dtoIn,
    id: notes[index].id,
    createdAt: notes[index].createdAt
  };
  return notes[index];
}

/**
 * remove(id) → uuObject
 * Deletes a note object by id.
 * @param {string} id
 * @returns {Object|null}
 */
function remove(id) {
  const index = notes.findIndex((note) => note.id === id);
  if (index === -1) return null;
  const deleted = notes.splice(index, 1)[0];
  return deleted;
}

module.exports = { create, get, list, update, remove };
