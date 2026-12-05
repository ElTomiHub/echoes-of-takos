import { randomBytes } from 'node:crypto';
import { RequestError } from './account-validation.mjs';
import { applyCoopCommand, coopStatus, coopView, createCoopRoom } from './coop-run.mjs';

const codePattern=/^[0-9a-f]{14}$/;
const members=room=>room.players.map(player=>player.accountId);
const publicRoom=(row,account)=>({code:row.code,revision:row.revision,...coopView(row.data,account)});

export function makeCoopService(store){
  return async ({method,route,account,body,query})=>{
    if(!account)throw new RequestError(401,'Sign in to join a co-op expedition.');
    const accountId=String(account.id);
    if(route==='/coop/records'&&method==='GET'){
      const bySize={
        2:{completed:0,wins:0,bestFloor:0},
        3:{completed:0,wins:0,bestFloor:0}
      };
      const recent=[];
      const before=new Date().toISOString();
      const pageSize=100;
      for(let offset=0;;offset+=pageSize){
        const rows=await store.finished(accountId,before,offset,pageSize);
        for(const row of rows){
          const totals=bySize[row.size];
          const player=row.players.find(member=>member.accountId===accountId);
          if(!totals||!player)continue;
          const floor=row.floor+1;
          totals.completed++;
          if(row.outcome==='victory')totals.wins++;
          totals.bestFloor=Math.max(totals.bestFloor,floor);
          if(recent.length<12)recent.push({
            size:row.size,starter:player.starter,outcome:row.outcome,floor,date:row.updated_at
          });
        }
        if(rows.length<pageSize)break;
      }
      return {bySize,recent};
    }
    if(route==='/coop'&&method==='GET'){
      const rooms=await store.list(accountId);
      return {rooms:rooms.map(row=>({
        code:row.code,status:coopStatus(row.data),updated:row.updated_at,
        floor:row.data.run?.floor,players:row.data.players.map(player=>player.name),size:row.data.size
      }))};
    }
    if(route==='/coop'&&method==='POST'){
      const data=createCoopRoom(account,body.size);
      const code=randomBytes(7).toString('hex');
      const row=await store.create({code,revision:0,data,members:members(data),updated_at:new Date().toISOString()});
      return publicRoom(row,account);
    }
    const code=route.slice('/coop/'.length);
    if(!route.startsWith('/coop/')||!codePattern.test(code))throw new RequestError(404,'Room not found.');
    if(method==='GET'){
      const row=await store.get(code);
      if(!row?.members.includes(accountId))throw new RequestError(404,'Room not found.');
      return query.get('after')===String(row.revision)?{code,revision:row.revision}:publicRoom(row,account);
    }
    if(method!=='POST')throw new RequestError(405,'Method not allowed.');
    for(let attempt=0;attempt<3;attempt++){
      const row=await store.get(code);
      const join=body.action==='join';
      if(!row||!join&&!row.members.includes(accountId))throw new RequestError(404,'Room not found.');
      const room=row.data;
      if(!join&&(body.phase!==coopStatus(room)||body.floor!==room.run?.floor||
         body.phase==='combat'&&body.turn!==room.run.combat.turn)){
        throw new RequestError(409,'The expedition moved on. Check the updated room and try again.');
      }
      if(!applyCoopCommand(room,account,body))return publicRoom(row,account);
      const saved=await store.update({...row,revision:row.revision+1,members:members(room),updated_at:new Date().toISOString()},row.revision);
      if(saved)return saved.members.includes(accountId)?publicRoom(saved,account):{code,left:true};
    }
    throw new RequestError(409,'The room is busy. Try that action again.');
  };
}

export function cloudCoopStore(database){
  const table='takos_coop_rooms';
  return {
    async list(id){
      return database(table,{members:`cs.{${id}}`,order:'updated_at.desc',limit:'20'});
    },
    async finished(id,before,offset,limit){
      return database(table,{
        select:'updated_at,size:data->size,players:data->players,outcome:data->run->>phase,floor:data->run->floor',
        members:`cs.{${id}}`,'data->run->>phase':'in.(victory,defeat)',updated_at:`lte.${before}`,
        order:'updated_at.desc,code.asc',offset,limit
      });
    },
    async get(code){return (await database(table,{code:`eq.${code}`,limit:'1'}))[0];},
    async create(row){return (await database(table,{},'POST',row))[0];},
    async update(row,expected){
      return (await database(table,{code:`eq.${row.code}`,revision:`eq.${expected}`},'PATCH',row))[0];
    }
  };
}

export function sqliteCoopStore(db){
  db.exec(`
    CREATE TABLE IF NOT EXISTS coop_room (
      code TEXT PRIMARY KEY, revision INTEGER NOT NULL,
      data TEXT NOT NULL, members TEXT NOT NULL, updated_at TEXT NOT NULL
    );
  `);
  const get=db.prepare('SELECT * FROM coop_room WHERE code = ?');
  const list=db.prepare(`
    SELECT * FROM coop_room WHERE EXISTS (SELECT 1 FROM json_each(members) WHERE value = ?)
    ORDER BY updated_at DESC LIMIT 20
  `);
  const finished=db.prepare(`
    SELECT updated_at, json_extract(data,'$.size') AS size, json_extract(data,'$.players') AS players,
      json_extract(data,'$.run.phase') AS outcome, json_extract(data,'$.run.floor') AS floor
    FROM coop_room
    WHERE EXISTS (SELECT 1 FROM json_each(members) WHERE value = ?)
      AND updated_at <= ? AND json_extract(data,'$.run.phase') IN ('victory','defeat')
    ORDER BY updated_at DESC, code LIMIT ? OFFSET ?
  `);
  const create=db.prepare('INSERT INTO coop_room (code,revision,data,members,updated_at) VALUES (?,?,?,?,?)');
  const update=db.prepare('UPDATE coop_room SET revision=?, data=?, members=?, updated_at=? WHERE code=? AND revision=?');
  const decode=row=>row&&{...row,data:JSON.parse(row.data),members:JSON.parse(row.members)};
  return {
    list:id=>list.all(id).map(decode),
    finished:(id,before,offset,limit)=>finished.all(id,before,limit,offset)
      .map(row=>({...row,players:JSON.parse(row.players)})),
    get:code=>decode(get.get(code)),
    create(row){
      create.run(row.code,row.revision,JSON.stringify(row.data),JSON.stringify(row.members),row.updated_at);
      return row;
    },
    update(row,expected){
      const result=update.run(row.revision,JSON.stringify(row.data),JSON.stringify(row.members),row.updated_at,row.code,expected);
      return result.changes?row:undefined;
    }
  };
}
