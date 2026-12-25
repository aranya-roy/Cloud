const {
    getPass,
    getUser,
    createUser
} = require("./database/database.js");
const bcrypt = require('bcrypt');
const express = require("express");
const path = require('path');
const rateLimit = require('express-rate-limit');
const multer=require('multer');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const dotenv = require("dotenv");
const pino = require("pino");
const pretty = require('pino-pretty');
const logger = pino(pretty())
dotenv.config();

const fileStorageEngine=multer.diskStorage({
  destination: (req,file,cb)=>{
    const username = req.user.username;
    if (!fs.existsSync('./Files/'+username)) {
    fs.mkdirSync('./Files/'+username);
    }
    cb(null,'./Files/'+username)
  },
  filename:(req,file,cb)=>{
    cb(null,Date.now()+'--'+file.originalname)
  }
  })
const upload=multer({storage:fileStorageEngine})


const app = express();
const PORT = 3000;


let limiter=rateLimit({
  max:100,
  windowMs: 60000,
  message: 'Too many requests!'
});

app.use('/',limiter);
app.use(express.json());
app.use(express.static(path.join(__dirname, 'frontend')));

function authenticateToken(req,res,next){
  const authHeader=req.headers['authorization']
  const token=authHeader && authHeader.split(' ')[1]
  if(token!=null){
    jwt.verify(token,process.env.ACCESS_TOKEN_SECRET,(err,user)=>{
      if(err){
        logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (Message): Session Token Verification Failure!`);
        return res.send("ACCESS DENIED!")
      } 
        req.user=user
        next()
    })
  }
  else{
    logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (Message): Session Token Verification Failure!`);
    return res.send("ACCESS DENIED!")
  }
}

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});



app.post("/user",authenticateToken, async (req, res) => {
  logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (Message): Login Successful!`);
  res.sendFile(path.join(__dirname, 'frontend', 'user.html'));
});



app.post("/user/files",authenticateToken,upload.single("file"),(req, res) => {
  if (!req.file) {
        logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (Message): No file uploaded!`);
        return res.status(400).json({
            message: "No file uploaded!"
        });
    }
    
    logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (Message): File uploaded successfully!`);
    return res.json({
        message: "File uploaded successfully!",
        filename: req.file.filename
    });
});


app.get("/user/files",authenticateToken,(req,res)=>{
  const username=req.user.username
  if (!fs.existsSync('./Files/'+username)) {
    logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (Message): No files found!`);
    res.send(JSON.stringify({ files: [] }));
  }
  else{
    fs.readdir('./Files/'+username, (err, files) => {
        if (err) {
            logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (Message): Could not retrieve files!`);
            res.send("Could not retrieve files!")
        }
        logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (View Files): ${JSON.stringify({ files: files })}`);
        res.send(JSON.stringify({ files: files }));
    });
  }
})


app.post("/user/files/download",authenticateToken,(req,res)=>{
  const filePath="./Files/"+req.user.username+"/"+req.body.filename;
  logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (Download): ${filePath}`);
  res.download(filePath);
})


app.delete("/user/files/delete",authenticateToken,(req,res)=>{
  const filePath="./Files/"+req.user.username+"/"+req.body.filename;
  fs.unlink(filePath, (err) => {
        if (err) {
            logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (File): ${filePath} (Message): Deletion Failed!`);
            return res.status(404).json({ response: "Deletion Failed!" });
        }
        logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (File): ${filePath} (Message): Deletion Success!`);
        res.json({ response: "Deletion Success!" });
    });
})



app.post("/", async (req, res) => {
  const username = req.body.username;
  const password = req.body.password;
  const mode = req.body.mode;
  if(mode=="Login"){
    const user=await getUser(username)
    if(user==undefined){
      logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (Username): ${username} (Password): ${password} (Message): User not found!`);
      res.setHeader('Content-Type', 'application/json');
      res.send(JSON.stringify({ message: 'User not found!' }));
    }
    else{
      const userpass=await getPass(username)
      const isValid=await bcrypt.compare(password,userpass.password)
      if(!isValid){
        logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (Username): ${username} (Password): ${password} (Message): Password Incorrect!`);
        res.setHeader('Content-Type', 'application/json');
        res.send(JSON.stringify({ message: 'Password Incorrect!' }));
      }
      else{
        const user={username:username}
        const accessToken=jwt.sign(user, process.env.ACCESS_TOKEN_SECRET,{ expiresIn: '1h' })
        logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (Username): ${username} (Password): ${password} (Message): Password Correct!`);
        res.setHeader('Content-Type', 'application/json');
        res.send(JSON.stringify({ message: 'Password Correct!', token: accessToken }));
      }
    }
  }
  else{
    const user=await getUser(username)
    if(user!=undefined){
      logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (Username): ${username} (Password): ${password} (Message): Username not unique!`);
      res.setHeader('Content-Type', 'application/json');
      res.send(JSON.stringify({ message: 'Username not unique!' }));
    }
    else{
      const salt=bcrypt.genSaltSync(10)
      const hash=await bcrypt.hash(password,salt)
      await createUser(username,hash);
      logger.info(`(Source IP): ${req.ip} (Method): ${req.method} (Endpoint): ${req.originalUrl} (Username): ${username} (Password): ${password} (Message): User created!`);
      res.setHeader('Content-Type', 'application/json');
      res.send(JSON.stringify({ message: 'User created!' }));
    }
  }
});



app.listen(PORT, () => {
  logger.info(`Server is running on http://localhost:${PORT}`);
});