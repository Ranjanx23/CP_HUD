export type TopicSignal={name:string;mastery:number;recencyDays:number;contestRoi:number};
export function priorityScore(t:TopicSignal){const decay=Math.exp(-Math.max(0,t.recencyDays)/30);return Math.round((100-t.mastery)*0.55+decay*20+Math.max(0,Math.min(100,t.contestRoi))*0.25)}
