import type {FastifyReply} from 'fastify';
import {prisma} from '../../lib/db.js';
import {config} from '../../lib/config.js';
import type {AuthRequest} from './authenticate.js';

/** Admin access is granted only to an authenticated account with a verified allowlisted email. */
export async function requireAdmin(req:AuthRequest,reply:FastifyReply){
  if(!req.userId)return reply.code(401).send({error:'unauthorized'});
  const email=await prisma.userEmail.findFirst({where:{userId:req.userId,email:config.ADMIN_EMAIL.toLowerCase(),isVerified:true},select:{id:true}});
  if(!email)return reply.code(403).send({error:'admin_access_required'});
}
