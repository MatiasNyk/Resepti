const express = require('express');
const bodyParser = require('body-parser'); // Nykyään ei varmaankaan tarvita expressin kanssa
const mysql = require('mysql');
const path = require('path');
const bcrypt = require('bcrypt');



const PORT = 3000;
const app = express();
//app.use(express.urlencoded({ extended: true })); tämä piti ottaa pois että sai rekisteröitymisen toimii
app.use(express.json());

const db = mysql.createConnection({
    host: 'localhost',
    user: 'sqluser',
    password: 'password',
    database: 'mydb'
});

db.connect(err => {
    if (err) throw err;
    console.log('Connected to MySQL database');
});

// Middleware for parsing application/x-www-form-urlencoded
app.use(bodyParser.urlencoded({ extended: false }));

//TODO:
// RESTful routes

/* // Ohjaa määrittelemättömiltä sivuilta etusivulle. Toimii tuplana '/':n kanssa, eli ei toimi.
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../Views','/index.html'));
});
*/ 
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../Views', '/index.html'));
})

app.get('/index.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Views', '/index.html'));
})

app.get('/reseptit_ulkoasu.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Views', '/reseptit_ulkoasu.html'));
})

app.get('/user-profile.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Views', '/user-profile.html'));
})

app.get('/signup-modal.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Views', '/signup-modal.html'));
})

app.get('/login-modal.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Views', '/login-modal.html'));
})




// Route for user registration
app.post('/register', (req, res) => {
    const { signupEmail, signupName, signupUsername, signupPassword } = req.body;
    const SELECT_USER_QUERY = 'SELECT * FROM mydb.Käyttäjä WHERE nimimerkki = ?';
    const INSERT_USER_QUERY = 'INSERT INTO mydb.Käyttäjä (nimi, nimimerkki, salasana, Sähköposti_sähköposti) VALUES (?, ?, ?, ?)';
    
    // Check if the username already exists
    db.query(SELECT_USER_QUERY, [signupUsername], (err, results) => {
      if (err) {
        return res.status(500).send('Error checking username existence');
      }
  
      if (results.length > 0) {
        return res.status(409).send('Username already exists');
      }
      
      // Hash the password
      bcrypt.hash(signupPassword, 10, (hashErr, hashedPassword) => {
        if (hashErr) {
          return res.status(500).send('Error hashing password');
        }
        
        // Insert the new user into the database
        db.query(INSERT_USER_QUERY, [signupName, signupUsername, hashedPassword, signupEmail], (insertErr) => {
          if (insertErr) {
            return res.status(500).send('Error registering user');
          }
  
          res.status(201).send('User registered successfully');
        });
      });
    });
});
  

// Route for handling login
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const SELECT_USER_QUERY = 'SELECT * FROM mydb.Käyttäjä WHERE nimimerkki = ?';

  db.query(SELECT_USER_QUERY, [username], (err, results) => {
    if (err) {
      return res.status(500).send('Error retrieving user from database');
    }

    if (results.length === 0) {
      return res.status(401).send('Invalid username or password');
    }

    const user = results[0];

    bcrypt.compare(password, user.password, (bcryptErr, bcryptResult) => {
      if (bcryptErr) {
        return res.status(500).send('Error comparing passwords');
      }

      if (!bcryptResult) {
        return res.status(401).send('Invalid username or password');
      }

      // Passwords match, user is authenticated
      // You can generate a session/token here
      res.send('Login successful');
    });
  });
});

app.listen(PORT, () => {
    console.log(`Listening on port ${PORT}`)
})


/* // ChatGPT:n esimerkki
const connection = mysql.createConnection({
    host: 'localhost',
    user: 'your_mysql_username',
    password: 'your_mysql_password',
    database: 'your_database_name'
});

connection.connect(err => {
    if (err) throw err;
    console.log('Connected to MySQL database');
});
*/
