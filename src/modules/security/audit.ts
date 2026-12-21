import {createHash} from 'node:crypto'; import {prisma} from '../../lib/db.js';
export async function audit(action:string,userId?:string,subject?:string,ip?:string,metadata?:object){await prisma.auditLog.create({data:{action,userId,subject,ipHash:ip?createHash('sha256').update(ip).digest('hex'):undefined,metadata:metadata as any}})}
