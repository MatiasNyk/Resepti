//ei toimi

const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../database'); // Assuming db.js contains your MySQL connection

router.post('/register', (req, res) => {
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
router.post('/login', (req, res) => {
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

module.exports = router;