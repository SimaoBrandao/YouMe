
const WebSocket = require("ws");
const PORT = 8080;
const wss = new WebSocket.Server({ port: PORT });
const users = new Map();

function send(ws,data){ if(ws.readyState===WebSocket.OPEN) ws.send(JSON.stringify(data)); }

function broadcastUsers(){
  for(const [current,socket] of users.entries()){
    send(socket,{type:"users",users:[...users.keys()].filter(u=>u!==current)});
  }
}

wss.on("connection",(ws)=>{
  let username=null;

  ws.on("message",(msg)=>{
    try{
      const data=JSON.parse(msg);

      if(!username && data.type!=="register"){
        return send(ws,{type:"error",message:"Not registered"});
      }

      switch(data.type){
        case "register":
          const name=String(data.username||"").trim();
          if(!name) return send(ws,{type:"register_error",message:"Invalid name"});
          if(users.has(name)) return send(ws,{type:"register_error",message:"Name already used"});
          username=name;
          users.set(username,ws);
          send(ws,{type:"register_success",username});
          broadcastUsers();
          break;

        case "call_request":
        case "call_accept":
        case "call_reject":
        case "offer":
        case "answer":
        case "candidate":
          if(users.has(data.to)){
            send(users.get(data.to),{
              type:data.type,
              from:username,
              data:data.data
            });
          }
          break;
      }
    }catch(e){
      send(ws,{type:"error",message:"Invalid message"});
    }
  });

  ws.on("close",()=>{
    if(username){ users.delete(username); broadcastUsers(); }
  });
});

console.log("Server running on "+PORT);
