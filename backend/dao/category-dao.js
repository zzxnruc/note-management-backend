// In-memory storage for categories.
// Data is stored in an array and is reset when the server restarts.
const categories = [];

/**
 * CategoryDAO
 *
 * Data Access Object for Category entities.
 *
 * DAO Method List:
 * | Name                            | Description                                  |
 * |---------------------------------|----------------------------------------------|
 * | create(dtoIn) → uuObject        | Creates a new category object                |
 * | get(id) → uuObject              | Returns category object based on category id |
 * | list() → uuObjectList           | Returns all category objects                 |
 * | update(id, dtoIn) → uuObject    | Updates category object                      |
 * | remove(id) → uuObject           | Deletes category object                      |
 */

function generateId() {
  return "cat" + Date.now() + Math.random().toString(36).substring(2, 7);
}

/**
 * create(dtoIn) → uuObject
 * Creates a new category object in the in-memory store.
 * @param {{ name: string, color?: string }} dtoIn
 * @returns {Object} Created category
 */
function create(dtoIn) {
  const category = {
    id: generateId(),
    name: dtoIn.name,
    color: dtoIn.color || null
  };
  categories.push(category);
  return category;
}

/**
 * get(id) → uuObject
 * Returns a category object based on category id.
 * @param {string} id
 * @returns {Object|undefined}
 */
function get(id) {
  return categories.find((category) => category.id === id);
}

/**
 * list() → uuObjectList
 * Returns all category objects.
 * @returns {Array}
 */
function list() {
  return categories;
}

/**
 * update(id, dtoIn) → uuObject
 * Updates a category object by id.
 * @param {string} id
 * @param {Object} dtoIn
 * @returns {Object|null}
 */
function update(id, dtoIn) {
  const index = categories.findIndex((category) => category.id === id);
  if (index === -1) return null;
  categories[index] = { ...categories[index], ...dtoIn, id: categories[index].id };
  return categories[index];
}

/**
 * remove(id) → uuObject
 * Deletes a category object by id.
 * @param {string} id
 * @returns {Object|null}
 */
function remove(id) {
  const index = categories.findIndex((category) => category.id === id);
  if (index === -1) return null;
  const deleted = categories.splice(index, 1)[0];
  return deleted;
}

module.exports = { create, get, list, update, remove };
