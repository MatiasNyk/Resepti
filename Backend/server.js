const express = require('express');
const bodyParser = require('body-parser'); // Nykyään ei varmaankaan tarvita expressin kanssa
const mysql = require('mysql');
const path = require('path');
const bcrypt = require('bcrypt');
const multer = require('multer');
const session = require('express-session');
const nodemailer = require('nodemailer');
const fs = require('fs');
//ei toimi const userRoutes = require('./routes/user');

const crypto = require('crypto');

// Generate a random string of specified length
const generateRandomString = (length) => {
  return crypto.randomBytes(Math.ceil(length / 2))
    .toString('hex') // Convert to hexadecimal format
    .slice(0, length); // Trim to desired length
};

const randomString = generateRandomString(32);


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

// Tämä mahdollistaa kuvien näyttämisen(Täytyy luoda "Backend"-kansioon "kuvat"-kansio, jonka sisälle täytyy luoda "uploads"-kansio. Uploads kansio on gitignoressa.)
app.use(express.static('kuvat'));

app.use(session({
  secret: randomString, // Change this to a long, random string
  resave: false,
  saveUninitialized: true
}));

// Mount the user router
//ei toimi app.use('/api/user', userRoutes);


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
  if (req.session.userId) {
    // Jos käyttäjän istuntotietoihin on tallennettu käyttäjäID, käyttäjä on kirjautunut sisään
    res.sendFile(path.join(__dirname, '../Views', '/user-profile.html'));
  } else {
    // Muussa tapauksessa käyttäjä ei ole kirjautunut sisään
    res.redirect('/');
  }
})

app.get('/signup-modal.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Views', '/signup-modal.html'));
})

app.get('/login-modal.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Views', '/login-modal.html'));
})

app.get('/recipe.html', (req, res) => {
    res.sendFile(path.join(__dirname, '../Views', '/recipe.html'));
});

app.get('/reset-password', (req, res) => {
  res.sendFile(path.join(__dirname, '../Views', '/reset-password.html'));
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
      db.query('SELECT * FROM mydb.käyttäjä WHERE Sähköposti_sähköposti = ?', [signupEmail], (err, result) => {
        if (err) {
          console.error('Error querying database:', err);
          return res.status(500).send('Error checking email availability');
        }
    
        if (result.length > 0) {
          // Email is already in use
          return res.status(400).send('Email is already in use');
        }
          // Hash the password
          bcrypt.hash(signupPassword, 10, (hashErr, hashedPassword) => {
            if (hashErr) {
              return res.status(500).send('Error hashing password');
            }
        
            // Insert the new user into the database
            db.query(INSERT_USER_QUERY, [signupName, signupUsername, hashedPassword, signupEmail], (insertErr) => {
              if (insertErr) {
                console.error('Error registering user:', insertErr);
                return res.status(500).send('Error registering user');
              }
      
              res.status(201).send('User registered successfully');
            });
          });
      });
    });
});
  

// Route for handling login
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const SELECT_USER_QUERY = 'SELECT * FROM mydb.Käyttäjä WHERE nimimerkki = ? OR Sähköposti_sähköposti = ?';

  db.query(SELECT_USER_QUERY, [username, username], (err, results) => {
    if (err) {
      return res.status(500).send('Error retrieving user from database');
    }

    if (results.length === 0) {
      return res.status(401).send('Invalid username or password');
    }

    const user = results[0];

    bcrypt.compare(password, user.salasana, (bcryptErr, bcryptResult) => {
      if (bcryptErr) {
        return res.status(500).send('Error comparing passwords');
      }

      if (!bcryptResult) {
        return res.status(401).send('Invalid username or password');
      }

      // Passwords match, user is authenticated
      // Store user data in session
      req.session.userId = results[0].idKäyttäjä;
      req.session.userEmail = results[0].Sähköposti_sähköposti;
      res.redirect('/user-profile.html');
    });
  });
});

// Tarkistaa onko käyttäjä kirjautunut sisälle
app.get('/tarkista-kirjautuminen', (req, res) => {
  if (req.session.userId) {
    // Jos käyttäjän istuntotietoihin on tallennettu käyttäjäID, käyttäjä on kirjautunut sisään
    res.status(200).json({ kirjautunut: true });
  } else {
    // Muussa tapauksessa käyttäjä ei ole kirjautunut sisään
    res.status(200).json({ kirjautunut: false });
  }
});

// Logout route
app.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Error logging out:', err);
      return res.status(500).send('Error logging out');
    }
    res.redirect('/');
  });
});

// Käyttäjän poistaminen
app.post('/delete-account', (req, res) => {
  // Perform authentication to verify the user's identity (e.g., check session or token)
  if (!req.session.userId) {
    return res.status(401).send('Unauthorized');
  }

  // Delete the user's account from the database
  const userId = req.session.userId;
  const DELETE_USER_QUERY = 'DELETE FROM mydb.Käyttäjä WHERE idKäyttäjä = ?';

  db.query(DELETE_USER_QUERY, [userId], (err, result) => {
    if (err) {
      console.error('Error deleting user:', err);
      return res.status(500).send('Error deleting user');
    }
    // Destroy the user's session or logout the user
    req.session.destroy();
    // Redirect the user to a confirmation page or display a success message
    res.redirect('/');
  });
});

// Salasanan palauttamis -sähköpostin lähetys
app.post('/resetpassword', (req, res) => {
  const email = req.body.email;

  let transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
          user: 'reseptisovellus@gmail.com', // Tähän syötetään sähköpostiosoitteesi, josta lähetät salasanan palautuslinkin
          pass: 'vldy thnc kojh xgwk' // Tähän syötetään sähköpostisi salasana
      }
  });

  // Check if the user exists in the database
  db.query('SELECT * FROM mydb.käyttäjä WHERE Sähköposti_sähköposti = ?', [email], (error, results) => {
    if (error) {
      console.error('Error retrieving user:', error);
      return res.status(500).send('Internal server error');
    }

    if (results.length === 0) {
      return res.status(404).send('User not found');
    }

    // Generate a unique reset token
    const token = crypto.randomBytes(20).toString('hex');

    // Store the token in the database
    db.query('INSERT INTO password_reset_tokens (email, token) VALUES (?, ?)', [email, token], (error) => {
      if (error) {
        console.error('Error storing reset token:', error);
        return res.status(500).send('Internal server error');
      }

      // Send the reset password email with the token
      const resetLink = `http://localhost:3000/reset-password?token=${token}`;

      let mailOptions = {
          from: 'reseptisovellus@gmail.com',
          to: email,
          subject: 'Salasanan palautus',
          text: resetLink
      };

      transporter.sendMail(mailOptions, (error, info) => {
          if (error) {
              console.log(error);
              res.status(500).send("Virhe salasanan palautuksessa.");
          } else {
              console.log('Email sent: ' + info.response);
              res.status(200).send("Salasanan palautuslinkki lähetettiin sähköpostiisi.");
          }
      });
    });
  });
});

// Endpoint for resetting password
app.post('/reset-password', (req, res) => {
  const { token, newPassword } = req.body;

  // Check if the token exists in the database
  db.query('SELECT email FROM password_reset_tokens WHERE token = ?', [token], (error, results) => {
    if (error) {
      console.error('Error checking reset token:', error);
      return res.status(500).send('Internal server error');
    }

    if (results.length === 0) {
      return res.status(400).send('Invalid reset token');
    }

    const email = results[0].email;
    
    // Hash the password
    bcrypt.hash(newPassword, 10, (err, newHashedPassword) => {
      if (err) {
        console.error('Error hashing password:', err);
      }
    

      // Update the user's password in the database
      db.query('UPDATE mydb.käyttäjä SET salasana = ? WHERE Sähköposti_sähköposti = ?', [newHashedPassword, email], (error) => {
        if (error) {
          console.error('Error updating password:', error);
          return res.status(500).send('Internal server error');
        }

        // Delete the reset token from the database
        db.query('DELETE FROM password_reset_tokens WHERE token = ?', [token], (error) => {
          if (error) {
            console.error('Error deleting reset token:', error);
          }
        });

        res.status(200).send('Password reset successful');
      });
    });
  });
});

// Add recipe to favorites
app.post('/favorites', (req, res) => {
  const userId = req.session.userId;
  const recipeId = req.body.recipeId;
  // Insert the favorite into the database
  db.query('INSERT INTO mydb.suosikit (user_id, recipe_id) VALUES (?, ?)',
    [userId, recipeId],
    (err, result) => {
      if (err) {
        console.error('Error adding favorite:', err);
        return res.status(500).send('Error adding favorite');
      }
      res.status(201).send('Recipe added to favorites');
    });
});

// Remove recipe from favorites
app.post('/favorites-remove', (req, res) => {
  const userId = req.session.userId;
  const recipeId = req.body.recipeIdDelete;
  
  db.query('SELECT * FROM mydb.suosikit WHERE user_id = ? AND recipe_id = ?', [userId, recipeId], (err, result) => {
    if (err) {
      console.error('Error querying database:', err);
      res.status(500).send('Error fetching recipe details');
      return;
    }

    if (result.length === 0) {
      res.status(404).send('Recipe not found');
    } else {
      // Delete the favorite from the database
      db.query('DELETE FROM mydb.suosikit WHERE user_id = ? AND recipe_id = ?',
        [userId, recipeId],
        (err, result) => {
          if (err) {
            console.error('Error removing favorite:', err);
            return res.status(500).send('Error removing favorite');
          }
          res.status(200).send('Recipe removed from favorites');
        });
    }
  });  
});


// Set up multer middleware
/*const upload = multer({
  dest: 'uploads/', // Destination directory for uploaded files
  limits: {
    fileSize: 1024 * 1024 * 5 // 5 MB limit for file size
  },
  fileFilter: (req, file, cb) => {
    // Check file type
    if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
      return cb(new Error('Only image files are allowed'));
    }
    cb(null, true);
  }
});*/
// Define the upload directory
const uploadDirectory = 'kuvat/uploads';

// Create the uploads directory if it doesn't exist
if (!fs.existsSync(uploadDirectory)) {
  fs.mkdirSync(uploadDirectory, { recursive: true });
}

// Define Multer upload middleware without storage
const upload = multer();

// Reseptin luominen
app.post('/uusiResepti', upload.single('kuva'), (req, res) => {
  const { nimi, ainesosat, valmistuskuvaus, avainsanat, nakyvyys } = req.body;

  // Muunna näkyvyys tekstiarvosta booleaniksi
  const näkyvyysBoolean = nakyvyys === 'kaikille' ? true : false;

  // Määrittele tietokantakysely
  const INSERT_RECIPE_QUERY = 'INSERT INTO mydb.Resepti (nimi, ainesosat, valmistuskuvaus, kuvat, avainsanat, nakyvyys, Käyttäjä_idKäyttäjä, Käyttäjä_Sähköposti_sähköposti) VALUES (?, ?, ?, ?, ?, ?, ?, ?)';

  const userId = req.session.userId;
  const userEmail = req.session.userEmail;

  // Get the file from the request
  const file = req.file;
  // Check if file exists
  if (!file) {
    return res.status(400).send('No file uploaded');
  }
  try {
    // Create the desired file path
    const filePath = path.join(uploadDirectory, file.originalname);

    // Save the file to the specified path
    fs.writeFileSync(filePath, file.buffer);

    // File saved successfully
    console.log('File uploaded successfully');
  } catch (err) {
    // Handle errors
    console.error('Error uploading file:', err);
    //res.status(500).send('Error uploading file');
  }
  const savePath = 'uploads/';
  const kuvaPath = path.join(savePath, file.originalname);
  // Get file path of uploaded image (multer adds 'file' or 'files' object to the request)
  //const kuvaPath = req.file ? req.file.path : null;

  // Suorita tietokantakysely
  db.query(INSERT_RECIPE_QUERY, [nimi, ainesosat, valmistuskuvaus, kuvaPath, avainsanat, näkyvyysBoolean, userId, userEmail], (err, result) => {
    if (err) {
      console.error('Error creating recipe:', err);
      return res.status(500).send('Error creating recipe');
    }
    res.status(201).send('Recipe created successfully');
  });
});

// Search route and handling
app.get('/search', (req, res) => {
  const query = req.query.q;
  if (!query) {
    res.status(400).json({ error: 'Missing search query' });
    return;
  }

  const visibilityCondition = req.session.userId ? '' : 'AND nakyvyys = true';
  const sql = `SELECT * FROM mydb.Resepti WHERE (nimi LIKE '%${query}%' OR ainesosat LIKE '%${query}%' OR avainsanat LIKE '%${query}%') ${visibilityCondition}`;

  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error executing SQL query:', err);
      res.status(500).json({ error: 'Internal server error' });
      return;
    }
    res.json(results);
  });
});

/*
// Search route and handling
app.get('/search', (req, res) => {
  const query = req.query.q;
  if (!query) {
    res.status(400).json({ error: 'Missing search query' });
    return;
  }

  const sql = `SELECT * FROM mydb.Resepti WHERE nimi LIKE '%${query}%' OR ainesosat LIKE '%${query}%' OR avainsanat LIKE '%${query}%'`;
  db.query(sql, (err, results) => {
    if (err) {
      console.error('Error executing SQL query:', err);
      res.status(500).json({ error: 'Internal server error' });
      return;
    }
    res.json(results);
  });
});*/

// Route to fetch recipe details based on ID
app.get('/recipes/:id', (req, res) => {
  const recipeId = req.params.id;

  // Query the database for the recipe with the matching ID
  db.query('SELECT * FROM mydb.resepti WHERE idResepti = ?', [recipeId], (err, recipeResult) => {
    if (err) {
      console.error('Error querying database:', err);
      res.status(500).send('Error fetching recipe details');
      return;
    }

    if (recipeResult.length === 0) {
      res.status(404).send('Recipe not found');
      return;
    } //else {
      //res.json(result[0]);
    //}

    const recipeData = recipeResult[0];

    // Fetch the user's username based on the user ID from the recipe data
    db.query('SELECT nimimerkki FROM mydb.Käyttäjä WHERE idKäyttäjä = ?', [recipeData.Käyttäjä_idKäyttäjä], (err, userResult) => {
      if (err) {
        console.error('Error querying database for user:', err);
        res.status(500).send('Error fetching user details');
        return;
      }

      if (userResult.length === 0) {
        res.status(404).send('User not found');
        return;
      }

      const userData = userResult[0];

      // Include the user's username in the recipe data
      const recipeWithUsername = {
        Käyttäjä_idKäyttäjä: recipeData.idResepti,
        nimi: recipeData.nimi,
        ainesosat: recipeData.ainesosat,
        valmistuskuvaus: recipeData.valmistuskuvaus,
        kuvat: recipeData.kuvat,
        avainsanat: recipeData.avainsanat,
        Käyttäjä_idKäyttäjä: recipeData.Käyttäjä_idKäyttäjä,
        Käyttäjä_Sähköposti_sähköposti: recipeData.Käyttäjä_Sähköposti_sähköposti,
        nimimerkki: userData.nimimerkki  // Add the username here
      };

      // Send the response with recipe details including user's username
      res.json(recipeWithUsername);
    });
  });
});

// Reseptin muokkaus
app.put('/recipes/:id', (req, res) => {
  // Oletetaan, että sessiossa on käyttäjän id
  const userId = req.session.userId;
  const recipeId = req.params.id;
  const { nimi, ainesosat, valmistuskuvaus } = req.body;

  if (!userId) {
    return res.status(401).json({ error: 'Kirjautuminen vaaditaan.' });
  }

  // Tarkista ensin, että käyttäjä on reseptin luoja
  const checkQuery = 'SELECT Käyttäjä_idKäyttäjä FROM mydb.Resepti WHERE idResepti = ?';
  db.query(checkQuery, [recipeId], (err, results) => {
    if (err) {
      console.error('Tietokantavirhe:', err);
      return res.status(500).json({ error: 'Palvelinvirhe.' });
    }
    if (results.length === 0 || results[0].Käyttäjä_idKäyttäjä !== userId) {
      return res.status(403).json({ error: 'Ei oikeutta muokata reseptiä.' });
    }

    // Jos käyttäjällä on oikeudet, päivitä resepti
    const updateQuery = 'UPDATE mydb.Resepti SET nimi = ?, ainesosat = ?, valmistuskuvaus = ? WHERE idResepti = ?';
    db.query(updateQuery, [nimi, JSON.stringify(ainesosat), valmistuskuvaus, recipeId], (updateErr, updateResults) => {
      if (updateErr) {
        console.error('Muokkausvirhe:', updateErr);
        return res.status(500).json({ error: 'Muokkaus epäonnistui.' });
      }
      res.json({ message: 'Resepti päivitetty onnistuneesti.' });
    });
  });
});


// Reseptin poistaminen
app.delete('/recipes/:id', (req, res) => {
  const userId = req.session.userId;
  const recipeId = req.params.id;

  if (!userId) {
    return res.status(401).send('Kirjautuminen vaaditaan.');
  }

  // Tarkista, että käyttäjä on reseptin luoja
  const checkQuery = 'SELECT Käyttäjä_idKäyttäjä FROM mydb.Resepti WHERE idResepti = ?';
  db.query(checkQuery, [recipeId], (err, results) => {
    if (err) {
      console.error('Tietokantavirhe:', err);
      return res.status(500).send('Palvelinvirhe.');
    }
    if (results.length === 0 || results[0].Käyttäjä_idKäyttäjä !== userId) {
      return res.status(403).send('Ei oikeutta poistaa reseptiä.');
    }

    // Jos käyttäjällä on oikeudet, poista resepti
    const deleteQuery = 'DELETE FROM mydb.Resepti WHERE idResepti = ?';
    db.query(deleteQuery, [recipeId], (deleteErr, deleteResults) => {
      if (deleteErr) {
        console.error('Poistovirhe:', deleteErr);
        return res.status(500).send('Reseptin poisto epäonnistui.');
      }
      res.send('Resepti poistettu onnistuneesti.');
    });
  });
});

// Esimerkki käyttäjän omien reseptien hakemisesta tietokannasta
app.get('/kayttajan_omatreseptit', (req, res) => {
  const userId = req.session.userId; // Oletetaan, että käyttäjän id tallennetaan istuntoon

  if (!userId) {
    res.status(401).json({ error: 'Käyttäjä ei ole kirjautunut sisään' });
    return;
  }

  const query = 'SELECT * FROM resepti WHERE Käyttäjä_idKäyttäjä = ?'; // Kysely vain nimen hakemiseksi
  db.query(query, [userId], (err, results) => {
    if (err) {
      console.error('Virhe haettaessa käyttäjän omia reseptejä:', err);
      res.status(500).json({ error: 'Virhe tietokantahaussa' });
      return;
    }
    res.json(results); // Palautetaan käyttäjän omat reseptit nimet JSON-muodossa
  });
});

// Käyttäjän suosikkireseptien haku tietokannasta
app.get('/kayttajan_suosikkireseptit', (req, res) => {
  const userId = req.session.userId; // Olettaen, että käyttäjän id on tallennettu istuntoon

  if (!userId) {
    res.status(401).json({ error: 'Käyttäjä ei ole kirjautunut sisään' });
    return;
  }

  const query = 'SELECT resepti.nimi, suosikit.recipe_id FROM suosikit INNER JOIN resepti ON suosikit.recipe_id = resepti.idResepti WHERE suosikit.user_id = ?';
  db.query(query, [userId], (err, results) => {
    if (err) {
      console.error('Virhe haettaessa käyttäjän suosikkireseptejä:', err);
      res.status(500).json({ error: 'Virhe tietokantahaussa' });
      return;
    }
    res.json(results);
  });
});

// Reseptin haku tietokannasta uusimpien reseptien osalta
app.get('/reseptituusin', (req, res) => {
  const query = req.session.userId ?
    'SELECT * FROM resepti ORDER BY idResepti DESC LIMIT 2' :
    'SELECT * FROM resepti WHERE nakyvyys = true ORDER BY idResepti DESC LIMIT 2';
  
  db.query(query, (err, results) => {
    if (err) {
      console.error('Virhe haettaessa uusimpia reseptejä:', err);
      res.status(500).send('Virhe tietokantahaussa');
      return;
    }
    res.json(results);
  });
});

/*
// Reseptin haku tietokannasta uusimpien reseptien osalta
app.get('/reseptituusin', (req, res) => {
  const query = 'SELECT * FROM resepti ORDER BY idResepti DESC LIMIT 2';
  db.query(query, (err, results) => {
    if (err) {
      console.error('Virhe haettaessa uusimpia reseptejä:', err);
      res.status(500).send('Virhe tietokantahaussa');
      return;
    }
    res.json(results);
  })
})*/


// Reseptin lisääminen tietokantaan
/*
app.post('/resepti', (req, res) => {
  const { nimi, ainesosat, valmistuskuvaus, avainsanat, nakyvyys } = req.body;
  // Oletetaan, että käyttäjän id ja sähköposti tunnistetaan kirjautumisen perusteella
  const kayttajaId = // Kirjautuneen käyttäjän ID;
  const kayttajaSahkoposti = // Kirjautuneen käyttäjän sähköposti;

  const query = 'INSERT INTO resepti (nimi, ainesosat, valmistuskuvaus, avainsanat, Käyttäjä_idKäyttäjä, Käyttäjä_Sähköposti_sähköposti) VALUES (?, ?, ?, ?, ?, ?)';
  db.query(query, [nimi, ainesosat, valmistuskuvaus, avainsanat, kayttajaId, kayttajaSahkoposti], (err, results) => {
    if (err) {
      console.error('Error adding recipe:', err);
      res.status(500).send('Error adding recipe');
      return;
    }
    res.send({ message: 'Recipe added succesfully', idResepti: results.insertId });
  });
});
*/

// Oletetaan, että käyttäjän id on tallennettu istuntoon
app.get('/tarkista_admin', (req, res) => {
  const userId = req.session.userId; // Olettaen, että käyttäjän id on tallennettu istuntoon

  if (!userId) {
    res.status(401).json({ error: 'Käyttäjä ei ole kirjautunut sisään' });
    return;
  }

  // Tarkista, onko käyttäjä admin
  const query = 'SELECT isAdmin FROM Käyttäjä WHERE idKäyttäjä = ?';
  db.query(query, [userId], (err, results) => {
    if (err) {
      console.error('Virhe tarkistaessa käyttäjän admin-oikeuksia:', err);
      res.status(500).json({ error: 'Virhe tietokantahaussa' });
      return;
    }

    if (results.length === 0) {
      res.status(404).json({ error: 'Käyttäjää ei löydy' });
      return;
    }

    const isAdmin = results[0].isAdmin === 1; // Olettaen, että isAdmin on 1 jos käyttäjä on admin, muuten 0
    res.json({ isAdmin });
  });
});


// Backend: Lisää tarvittavat käsittelijät
app.get('/hae_kayttajat', (req, res) => {
  const query = 'SELECT idKäyttäjä, nimimerkki FROM Käyttäjä';
    db.query(query, (err, results) => {
        if (err) {
            console.error('Virhe käyttäjien hakemisessa:', err);
            res.status(500).json({ error: 'Virhe tietokantahaussa' });
            return;
        }

        // Lähetä käyttäjätietojen JSON-muotoinen vastaus
        res.json(results);
    });
});

// Adminin käyttäjän poisto
app.delete('/poista_kayttaja/:userId', (req, res) => {
  const userId = req.params.userId;

  // Suorita tietokantakysely käyttäjän poistamiseksi
  const query = 'DELETE FROM Käyttäjä WHERE idKäyttäjä = ?';
  db.query(query, [userId], (err, result) => {
      if (err) {
          console.error('Virhe käyttäjän poistamisessa:', err);
          res.status(500).json({ error: 'Virhe tietokantatoiminnossa' });
          return;
      }

      // Käyttäjä on poistettu onnistuneesti
      res.status(204).end(); // Palautetaan 204 No Content -statuskoodi
  });
});


// Reseptin haku tietokannasta
app.get('/resepti', (req, res) => {
  const query = req.session.userId ? 
    'SELECT * FROM resepti ORDER BY idResepti DESC' : 
    'SELECT * FROM resepti WHERE nakyvyys = true ORDER BY idResepti DESC';
  
  db.query(query, (err, results) => {
    if (err) {
      console.error('Virhe haettaessa reseptejä:', err);
      res.status(500).send('Virhe tietokantahaussa');
      return;
    }
    res.json(results);
  });
});


/*
// Reseptin haku tietokannasta
app.get('/resepti', (req, res) => {
  const query = 'SELECT * FROM resepti ORDER BY idResepti DESC';
  db.query(query, (err, results) => {
    if (err) {
      console.error('Virhe haettaessa reseptejä:', err);
      res.status(500).send('Virhe tietokantahaussa');
      return;
    }
    res.json(results);
  })
})*/

// Route to access user profile
app.get('/profile', (req, res) => { 
  const userId = req.session.userId;
  // Fetch user data from the database based on user ID
  db.query('SELECT nimimerkki, nimi, Sähköposti_sähköposti AS email FROM mydb.Käyttäjä WHERE idKäyttäjä = ?', [userId], (err, results) => {
    if (err) {
      console.log("error fetching user data");
      return res.status(500).json({ error: 'Error fetching user data' });
    }
    if (!results || results.length === 0) {
      console.log("error: user not found ");
      return res.status(404).json({ error: 'User not found' });
    }
    const userData = results[0];
    res.json(userData); // Send user data as JSON response
  });
});

// Handle user-submitted ratings
app.post('/recipes/:recipeId/rating', (req, res) => {
  const userId = req.session.userId; // Assuming userId is sent in the request body
  const recipeId = req.params.recipeId;
  const ratingValue = req.body.rating; // Assuming rating value is sent in the request body
  if (!userId) {
    res.status(401).json({ error: 'Käyttäjä ei ole kirjautunut sisään' });
    return;
  }
  
  // Validate rating data
  if (isNaN(ratingValue) || ratingValue < 1 || ratingValue > 5) {
    return res.status(400).json({ error: 'Invalid rating value' });
  }

  // Insert or update rating data in the database
  const sql = `
    INSERT INTO mydb.arvostelut (user_id, recipe_id, arvostelu)
    VALUES (?, ?, ?)
    ON DUPLICATE KEY UPDATE arvostelu = ?`;
  const values = [userId, recipeId, ratingValue, ratingValue];
  db.query(sql, values, (err, result) => {
    if (err) {
      console.error('Error saving rating:', err);
      return res.status(500).json({ error: 'Failed to save rating' });
    }
    res.status(201).json({ message: 'Rating saved successfully' });
  });
});

// Calculate and return the average rating for a recipe
app.get('/recipes/:recipeId/rating/average', (req, res) => {
  const recipeId = req.params.recipeId;
  const sql = 'SELECT AVG(arvostelu) AS averageRating FROM mydb.arvostelut WHERE recipe_id = ?';
  db.query(sql, [recipeId], (err, results) => {
    if (err) {
      console.error('Error retrieving average rating:', err);
      return res.status(500).json({ error: 'Failed to retrieve average rating' });
    }
    const averageRating = results[0].averageRating || 0;
    res.json({ averageRating });
  });
});

app.listen(PORT, () => {
    console.log(`Listening on port ${PORT}`)
})