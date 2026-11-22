import {env} from "./config/env.ts"
import {server} from "./app.ts"


server.listen({port:env.PORT,host:"0.0.0.0"}).then(()=>{
    console.log(`server rodando http://localhost:${process.env.PORT}`)
    console.log(`swagger rodando na porta http://localhost:${process.env.PORT}/vila-kiaxi/api-docs`)
}).catch((err)=>{
    server.log.error(err)
    process.exit(1)
})