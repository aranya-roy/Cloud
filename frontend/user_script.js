const token = sessionStorage.getItem('token');
const listEl=document.querySelector('ul');
async function downloadFile(filename){
    fetch(`http://localhost:3000/user/files/download`,
        {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body:JSON.stringify({
                filename:filename
            })
        }
    )
    .then(async (res)=>{
        const blob=await res.blob();
        const url=URL.createObjectURL(blob);
        const a=document.createElement('a');
        a.href=url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    });
}
async function deleteFile(filename){
    fetch(`http://localhost:3000/user/files/delete`,
        {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body:JSON.stringify({
                filename:filename
            })
        }
    );
}
function files(){
    fetch(`http://localhost:3000/user/files`,{
        method: 'GET',
        headers: {
                'Authorization': `Bearer ${token}`
            },
    })
    .then(res=>res.json())
    .then(data=>{
        data.files.forEach(file=>{
            listEl.insertAdjacentHTML('beforeend',`<li>${file} <button type="button" onclick="downloadFile('${file}')">Download</button> <button type="button" onclick="deleteFile('${file}')">Delete</button></li>`);
        })
})
}
const File=document.querySelector('.File');
File.addEventListener('submit',event=>{
    event.preventDefault();
    const FileData=new FormData(File);
    fetch(`http://localhost:3000/user/files`,{
        method: 'POST',
        headers: {
                'Authorization': `Bearer ${token}`
            },
        body: FileData
    })
    .then(res=>res.json())
    .then(data=>{
        data.array.forEach(element => {
            
        });
    })
})
files()