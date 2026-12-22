import awsLambdaFastify from '@fastify/aws-lambda';
import app from '../src/server.js';

const proxy=awsLambdaFastify(app);
export default async function handler(req:any,res:any){await app.ready();if(req.body!==undefined&&req.body!==null&&typeof req.body==='object'&&!Buffer.isBuffer(req.body)&&!(req.body instanceof Uint8Array))req.body=JSON.stringify(req.body);return proxy(req,res)}
