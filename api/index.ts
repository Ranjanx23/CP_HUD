import awsLambdaFastify from '@fastify/aws-lambda';
import app from '../src/server.js';

const proxy=awsLambdaFastify(app);
export default async function handler(req:any,res:any){await app.ready();return proxy(req,res)}
