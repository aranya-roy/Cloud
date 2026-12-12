function user(data) {
    fetch('http://localhost:3000/user',{
        method:'POST',
        headers: {
            'Authorization': `Bearer ${sessionStorage.getItem('token')}`
        },
    })
    .then(res => res.text())
    .then(html => {
    document.open();
    document.write(html);
    document.close();
});
}
const Login=document.querySelector('.Login');
Login.addEventListener('submit',event=>{
    event.preventDefault();
    const LoginData=new FormData(Login);
    const data=Object.fromEntries(LoginData);
    data.mode="Login";
    fetch('http://localhost:3000/',{
        method: 'POST',
        headers: {
            'Content-Type':'application/json'
        },
        body: JSON.stringify(data)
    })
    .then(res=>res.json())
    .then(msg=>{
        if(msg.message!="Password Correct!"){
            document.getElementById("LoginResult").innerText =msg.message;
        }
        else{
            sessionStorage.setItem('token', msg.token);
            user(data);
        }
    });
});
const SignUp=document.querySelector('.SignUp');
SignUp.addEventListener('submit',event=>{
    event.preventDefault();
    const SignUpData=new FormData(SignUp);
    const data=Object.fromEntries(SignUpData);
    data.mode="SignUp";
    fetch('http://localhost:3000/',{
        method: 'POST',
        headers: {
            'Content-Type':'application/json'
        },
        body: JSON.stringify(data)
    })
    .then(res=>res.json())
    .then(msg=>{
        document.getElementById("SignUpResult").innerText =msg.message;
    });
    
});
