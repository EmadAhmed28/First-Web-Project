const express = require('express');
const mysql = require('mysql2');
const session = require('express-session');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const app = express();
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'imges');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage: storage });

app.use(session({
  secret: 'secret-key',
  resave: false,
  saveUninitialized: true
}));

const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'project'
});

app.use(express.static(__dirname));
app.use('/imges', express.static(path.join(__dirname, 'imges')));

app.get('/', (req, res) => res.redirect('/login.html'));

// صفحات HTML
app.get('/login.html', (req, res) =>
   res.sendFile(path.join(__dirname, 'login.html')));

app.get('/registration.html', (req, res) => 
  res.sendFile(path.join(__dirname, 'registration.html')));



app.get('/ourproduct.html', (req, res) => 
  res.sendFile(path.join(__dirname, 'ourproduct.html')));

app.get('/searchproduct.html', (req, res) => 
  res.sendFile(path.join(__dirname, 'searchproduct.html')));


app.get('/dashboard.html', (req, res) => 
  res.sendFile(path.join(__dirname, 'dashboard.html')));

//secur
app.get('/home.html', (req, res) => {
  if (req.session.username) {
    res.sendFile(path.join(__dirname, 'home.html'));
  } else {
    res.redirect('/login.html');
  }
});


app.get('/manageitems.html', (req, res) => {
  if (req.session.username && req.session.role === 'admin') {
    res.sendFile(path.join(__dirname, 'manageitems.html'));
  } else {
    res.redirect('/login.html');
  }
});


// تسجيل مستخدم
app.post('/register', (req, res) => {
  const nn = req.body.username;
  const pp = req.body.password;
  const em = req.body.email;
  const role = 'customer';

  const sql = "INSERT INTO users (username, password, role, email) VALUES ('" + nn + "', '" + pp + "', '" + role + "', '" + em + "')";
  db.query(sql, (err) => {
    if (err) return res.send('Error while registering');
    req.session.username = nn;
    req.session.role = role;
    res.redirect('/login.html');
  });
});

// تسجيل دخول
app.post('/login', (req, res) => {
  const nn = req.body.username;
  const pp = req.body.password;
  const sql = "SELECT * FROM users WHERE username = '" + nn + "' AND password = '" + pp + "'";
  db.query(sql, (err, results) => {
    if (err) return res.send('Error while logging in');
    if (results.length > 0) {
      const user = results[0];
      req.session.username = user.username;
      req.session.role = user.role;
      if (user.role === 'admin') res.redirect('/manageitems.html');
      else res.redirect('/home.html');
    } else {
      res.send('Invalid username or password');
    }
  });
});

// قراءة المنتجات من ملف products.txt
app.get('/all_products', (req, res) => {
  fs.readFile(path.join(__dirname, 'products.txt'), 'utf8', (err, data) => {
    if (err) return res.status(500).json({ error: 'Failed to read products.txt' });
    try {
      const products = JSON.parse(data);
      res.json(products);
    } catch {
      res.status(500).json({ error: 'Invalid JSON format in products.txt' });
    }
  });
});


app.get('/process_cart', (req, res) => {
  const title = req.query.title;
  fs.readFile('products.txt', 'utf8', (err, data) => {
    if (err) return res.status(500).json({ error: 'File error' });
    try {
      const products = JSON.parse(data);
      const found = products.find(p => p.name && p.name.toLowerCase().includes(title.toLowerCase()));
      if (found) res.json({ title: found.name, price: found.price });
      else res.json({ title: "", price: 0 });
    } catch {
      return res.status(500).json({ error: 'Invalid JSON format' });
    }
  });
});


app.post('/create_order', (req, res) => {
  const { custname, total, ordate } = req.body;
  const sql = "INSERT INTO orders (custname, total, ordate) VALUES ('" + custname + "', '" + total + "', '" + ordate + "')";
  db.query(sql, (err) => {
    if (err) return res.status(500).send('error');
    res.send('ok');
  });
});



app.get('/process_product', function (req, res) {
  const sql = "SELECT * FROM items";
  db.query(sql, (err, rows) => {
    if (err) return res.status(500).send("Database error");
    res.json(rows);
  });
});


app.get('/process_detail', function (req, res) {
  const tt = req.query.title;
  const sql = "SELECT * FROM items WHERE title = '" + tt + "'";
  db.query(sql, (err, rows) => {
    if (err || rows.length === 0) return res.status(404).send("Item not found");
    res.json(rows[0]);
  });
});


app.post('/process_insert', upload.single("upfile"), function (req, res) {
  const t = req.body.title;
  const d = req.body.description;
  const p = req.body.price;
  const c = req.body.cata;
  const image = "imges/" + req.file.filename;

  const sql = "INSERT INTO items (title, description, price, cata, image) VALUES ('" + t + "','" + d + "','" + p + "','" + c + "','" + image + "')";
  db.query(sql, (err) => {
    if (err) return res.status(500).send("Insert failed");
    res.end("successfully added");
  });
});


app.post('/process_update', upload.single("upfile"), function (req, res) {
  const t = req.body.title;
  const d = req.body.description;
  const p = req.body.price;
  const c = req.body.cata;

  let sql;
  if (req.file) {
    const image = "imges/" + req.file.filename;
    sql = "UPDATE items SET description='" + d + "', price='" + p + "', cata='" + c + "', image='" + image + "' WHERE title='" + t + "'";
  } else {
    sql = "UPDATE items SET description='" + d + "', price='" + p + "', cata='" + c + "' WHERE title='" + t + "'";
  }

  db.query(sql, (err) => {
    if (err) return res.status(500).send("Update failed");
    res.end("successfully updated");
  });
});


app.delete('/process_delete', function (req, res) {
  const tt = req.query.title;
  const sql = "DELETE FROM items WHERE title = '" + tt + "'";
  db.query(sql, function (err, result) {
    if (err) return res.status(500).send("Delete failed");
    if (result.affectedRows > 0) res.send("successfully deleted");
    else res.send("item not found");
  });
});


app.post('/create_order_multiline', (req, res) => {
  const { custname, total, ordate, items } = req.body;
  const orderSql = "INSERT INTO orders (custname, total, ordate) VALUES ('" + custname + "', '" + total + "', '" + ordate + "')";

  db.query(orderSql, (err, result) => {
    if (err) return res.status(500).send("Order insert failed");

    const orderId = result.insertId;
    let values = "";

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      values += "('" + item.name + "', '" + item.price + "', '" + orderId + "')";
      if (i !== items.length - 1) values += ",";
    }

    const lineSql = "INSERT INTO orderlines (itemname, itemprice, orderid) VALUES " + values;

    db.query(lineSql, (err2) => {
      if (err2) return res.status(500).send("Orderlines insert failed");
      res.send("ok");
    });
  });
});


app.get('/dashboard_data', (req, res) => {
  const dashboard = {};
  db.query('SELECT COUNT(*) AS orderCount FROM orders', (err, result1) => {
    if (err) return res.status(500).json({ error: 'Order count error' });
    dashboard.orderCount = result1[0].orderCount;

    db.query('SELECT COUNT(*) AS productCount FROM items', (err, result2) => {
      if (err) return res.status(500).json({ error: 'Product count error' });
      dashboard.productCount = result2[0].productCount;

      db.query('SELECT SUM(total) AS totalSales FROM orders', (err, result3) => {
        if (err) return res.status(500).json({ error: 'Total sales error' });
        dashboard.totalSales = result3[0].totalSales || 0;

        db.query('SELECT * FROM orders ORDER BY id DESC LIMIT 5', (err, result4) => {
          if (err) return res.status(500).json({ error: 'Recent orders error' });
          dashboard.recentOrders = result4;
          res.json(dashboard);
        });
      });
    });
  });
});


app.get('/manageitems.html', (req, res) => {
  if (req.session.role === 'admin') {
    res.sendFile(path.join(__dirname, 'manageitems.html'));
  } else {
    res.status(403).send('Access denied. Admins only.');
  }
});

app.listen(3000, () => {
  console.log('Server running at http://localhost:3000');
});