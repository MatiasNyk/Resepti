const mysql = require('mysql');

// Luo yhteys
const connection = mysql.createConnection({
    host: 'localhost',
    user: 'sqluser',
    password: 'password',
    database: 'mydb'
});

// Testaa yhteyttä
connection.connect((err) => {
    if (err) {
        console.error('Virhe yhdistettäessä tietokantaan: ' + err.stack);
        return;
    }

    console.log('Yhdistetty tietokantaan ID: ' + connection.threadId);
});

// Suorita kyselyjä tietokantaan
connection.query('Select * from Käyttäjä;', (error, results, fields) => {
    if (error) throw error;
    console.log('Tietokannasta saadut tulokset:', results);
});

// Sulje yhteys
connection.end();