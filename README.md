# Note Management Backend Homework

Simple backend for Note Management Application.

## Entity relation

`Category 1:N Note`

One Category can contain many Notes. One Note belongs to exactly one Category.

## How to run

```bash
cd backend
npm install
npm start
```

Server runs on:

```
http://localhost:3000
```

## API commands

### Category

```
POST   /category/create
GET    /category/get/:id
GET    /category/list
PUT    /category/update/:id
DELETE /category/delete/:id
```

### Note

```
POST   /note/create
GET    /note/get/:id
GET    /note/list
PUT    /note/update/:id
DELETE /note/delete/:id
```

## Example requests

### Create a category
```bash
curl -X POST http://localhost:3000/category/create \
  -H "Content-Type: application/json" \
  -d '{"name":"School","color":"blue"}'
```

### Create a note
```bash
curl -X POST http://localhost:3000/note/create \
  -H "Content-Type: application/json" \
  -d '{"title":"Backend homework","content":"Prepare schema, DAO and API.","status":"active","categoryId":"<id from create>"}'
```

### List notes by category
```bash
curl http://localhost:3000/note/list?categoryId=<id>
```
