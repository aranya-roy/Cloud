const mysql = require("mysql2");
const dotenv = require("dotenv");
dotenv.config()

const pool=mysql.createPool({
    host : process.env.MYSQL_HOST,
    user : process.env.MYSQL_USER,
    password : process.env.MYSQL_PASS,
    database : process.env.MYSQL_DATABASE,
    allowPublicKeyRetrieval: true
}).promise()

async function getPass(username) {
    const [result]=await pool.query("select password from users where username=?;",[username])
    return result[0]
}
async function getUser(username) {
    const [result]=await pool.query("select username from users where username=?;",[username])
    return result[0]
}
async function createUser(username,password) {
    await pool.query("insert into users (username,password) values (?,?);",[username,password])
}

module.exports = {
    getPass,
    getUser,
    createUser
};