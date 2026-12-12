import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

test('pasta de instalação protegida mantém progresso em área pessoal após reinício', async t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'vale-storage-'));
  t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
  const root = path.join(fs.realpathSync(tmp),'app');
  for(const name of ['lib','campaigns']) {
    fs.cpSync(new URL('../'+name,import.meta.url),path.join(root,name),{recursive:true});
  }
  const data = path.join(root,'data');
  fs.mkdirSync(data);
  const id = 'vale-sangora-pt-br';
  const file = path.join(data,'state-'+id+'.json');
  fs.writeFileSync(file,JSON.stringify({campaignId:id,cursor:'original'}));
  fs.writeFileSync(path.join(data,'settings.json'),JSON.stringify({activeCampaign:id}));
  t.mock.method(os,'homedir',()=>path.join(tmp,'person'));
  const write = fs.writeFileSync;
  t.mock.method(fs,'writeFileSync',(target,...rest)=>{
    if(target.startsWith(root+path.sep)) throw Object.assign(new Error('negado'),{code:'EACCES'});
    return write(target,...rest);
  });
  const url=pathToFileURL(path.join(root,'lib/store.mjs'));
  const store=await import(url);
  assert.equal(store.getSettings().activeCampaign,id);
  assert.equal(store.readState(id).cursor,'original');
  assert.equal(store.getCampaign(id).id,id);
  store.writeState(id,{campaignId:id,cursor:'novo'});
  store.setPosition('pino',10,20);
  store.setSettings({peekDefault:true});
  const restarted=await import(url.href+'?restart');
  assert.equal(restarted.readState(id).cursor,'novo');
  assert.equal(restarted.getSettings().peekDefault,true);
  assert.equal(restarted.readPositions().pino.x,10);
  assert.equal(JSON.parse(fs.readFileSync(file)).cursor,'original');
});
