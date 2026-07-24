const express = require('express')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const path = require('path')
const cors = require('cors')

const app = express()

app.use(express.json())
app.use(cors())

const dbPath = path.join(__dirname, 'app.db')

let db = null

const initializationOfDBServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    const PORT = process.env.PORT || 5000

    app.listen(PORT, () => {
      console.log(`Server Running at http://localhost:${PORT}`)
    })
  } catch (error) {
    console.log(error.message)
  }
}

initializationOfDBServer()

const authenticateToken = (request, response, next) => {
  const authHeader = request.headers['authorization']

  if (!authHeader) {
    return response.status(401).json({message: 'Token Missing'})
  }

  const token = authHeader.split(' ')[1]

  jwt.verify(token, 'MY_SECRET_KEY', (error, payload) => {
    if (error) {
      return response.status(401).json({message: 'Invalid Token'})
    }

    request.user = payload
    next()
  })
}

app.post('/login', async (request, response) => {
  const {email, password} = request.body
  const user = await db.get(`SELECT * FROM user WHERE email = ?`, [email])
  if (!user) {
    return response.status(400).json({message: 'Invalid User'})
  }
  if (user.password !== password) {
    return response.status(400).json({
      message: 'Invalid Password',
    })
  }
  const payload = {
    id: user.id,
    email: user.email,
  }
  const jwtToken = jwt.sign(payload, 'MY_SECRET_KEY')
  response.json({
    message: 'Login Successful',
    jwtToken,
  })
})

app.get('/users', authenticateToken, async (request, response) => {
  try {
    const query = `SELECT * FROM user`
    const users = await db.all(query)
    response.send(users)
  } catch (error) {
    response.status(500).send(error.message)
  }
})

app.get('/categories', authenticateToken, async (request, response) => {
  try {
    const query = `SELECT * FROM Category`
    const categorys = await db.all(query)
    response.send(categorys)
  } catch (error) {
    response.status(500).send(error.message)
  }
})

app.get('/pages', authenticateToken, async (request, response) => {
  try {
    const query = `SELECT * FROM Page`
    const pages = await db.all(query)
    response.send(pages)
  } catch (error) {
    response.status(500).send(error.message)
  }
})

app.get('/activities', authenticateToken, async (request, response) => {
  try {
    const query = `SELECT * FROM ActivityLog`
    const activitys = await db.all(query)
    response.send(activitys)
  } catch (error) {
    response.status(500).send(error.message)
  }
})

app.post('/categories', authenticateToken, async (request, response) => {
  const {name, slug, description} = request.body
  await db.run(`INSERT INTO Category (name,slug,description) values (?,?,?)`, [
    name,
    slug,
    description,
  ])
  response.send('Category Created')
})

app.post('/pages', authenticateToken, async (request, response) => {
  const {title, slug, summary, content, status, categoryId} = request.body

  await db.run(
    `INSERT INTO Page(title,
slug,
summary,
content,
status,
categoryId)values(?,?,?,?,?,?)`,
    [title, slug, summary, content, status, categoryId],
  )
  response.send('Page Created')
})

app.get('/pages/:id', authenticateToken, async (request, response) => {
  const {id} = request.params
  const page = await db.get(
    `
SELECT *
FROM Page
WHERE id = ?
`,
    [id],
  )
  response.send(page)
})

app.put('/pages/:id', authenticateToken, async (request, response) => {
  const {id} = request.params
  const {title, summary, content, status} = request.body
  await db.run(
    `UPDATE Page SET title = ?,
  summary = ?,content=?,status=? where id = ?`,
    [title, summary, content, status, id],
  )
  response.send('Page Updated')
})

app.delete('/pages/:id', authenticateToken, async (request, response) => {
  const {id} = request.params
  await db.run(`DELETE FROM Page where id = ?`, [id])
  response.send('Page Deleted')
})

app.get('/categories/:id', authenticateToken, async (request, response) => {
  const {id} = request.params

  const category = await db.get('SELECT * FROM Category WHERE id=?', [id])

  response.send(category)
})

app.put('/categories/:id', authenticateToken, async (request, response) => {
  const {id} = request.params
  const {name, slug, description} = request.body

  await db.run(
    `UPDATE Category
     SET name=?, slug=?, description=?
     WHERE id=?`,
    [name, slug, description, id],
  )

  response.send('Category Updated')
})

app.delete('/categories/:id', authenticateToken, async (request, response) => {
  const {id} = request.params

  await db.run(`DELETE FROM Category WHERE id=?`, [id])

  response.send('Category Deleted')
})

app.get('/public/pages/:slug', async (request, response) => {
  const {slug} = request.params

  const page = await db.get('SELECT * FROM Page WHERE slug=?', [slug])

  response.send(page)
})

app.get('/dashboard', authenticateToken, async (request, response) => {
  const users = await db.get('SELECT COUNT(*) AS count FROM user')

  const pages = await db.get('SELECT COUNT(*) AS count FROM Page')

  const categories = await db.get('SELECT COUNT(*) AS count FROM Category')

  const activities = await db.get('SELECT COUNT(*) AS count FROM ActivityLog')

  response.json({
    users: users.count,
    pages: pages.count,
    categories: categories.count,
    activities: activities.count,
  })
})
app.post('/logout', (request, response) => {
  response.json({
    message: 'Logout Successful',
  })
})
