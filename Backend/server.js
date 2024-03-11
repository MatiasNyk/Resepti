const express = require('express');
//const bodyParser = require('body-parser'); // Nykyään ei varmaankaan tarvita expressin kanssa
const mysql = require('mysql');
const path = require('path');

const PORT = 3000;
const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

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
