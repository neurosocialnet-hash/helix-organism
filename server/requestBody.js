import express from './node_modules/express/index.js';

export function installRequestBody(app) {
  // Preserve complete population snapshots without enlarging unrelated routes.
  app.use('/learning/record', express.json({limit:'64mb'}));
  app.use(express.json({limit:'12mb'}));
  app.use((error,request,response,next)=>{
    if(error?.type==='entity.too.large') {
      return response.status(413).json({stored:false,verified:false,error:'REQUEST_BODY_TOO_LARGE',limitBytes:error.limit});
    }
    next(error);
  });
}
