


export class AppError extends Error{
    public readonly statusCode:number
    constructor(message:string,statusCode=500){
        super(message);
        this.name="AppError"
        this.statusCode=statusCode
        
    }
}

export class  NotFoundError extends AppError{
    constructor(entity="Recurso"){
        
        super(`${entity} não encontrado`,404)
    }
}

export class ConflitError extends AppError{
    constructor(message="Conflito de dados"){
        super(message,409)
    }
}

export class  UnauthorizedError extends AppError{
    constructor(entity="Recurso"){
        super(`${entity} não encontrado`,401)
    }
}

export class ForbiddenError extends AppError{
    constructor(message="Acesso negado"){
        super(message,403)
    }
}

export class BadRequestError extends AppError{
    constructor(message:string){
        super(message,400)
    }
}


