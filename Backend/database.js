const mysql = require('mysql');

// Luo yhteys
const db = mysql.createConnection({
    host: 'localhost',
    user: 'sqluser',
    password: 'password',
    database: 'mydb'
});

// Testaa yhteyttä
db.connect((err) => {
    if (err) {
        console.error('Virhe yhdistettäessä tietokantaan: ' + err.stack);
        return;
    }

    console.log('Yhdistetty tietokantaan ID: ' + db.threadId);
});

module.exports = db;

// Suorita kyselyjä tietokantaan
/*db.query('Select * from Käyttäjä;', (error, results, fields) => {
    if (error) throw error;
    console.log('Tietokannasta saadut tulokset:', results);
});*/

// Sulje yhteys
// db.end();