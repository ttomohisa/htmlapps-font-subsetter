const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');

const root=path.resolve(__dirname,'..');
const env=vm.createContext({TextDecoder,TextEncoder,setTimeout,clearTimeout});
for(const name of ['brotli-worker-bundle','subset-worker-core']){
  vm.runInContext(fs.readFileSync(path.join(root,'vendor',name+'.js'),'utf8'),env,{filename:name});
}
const load=ext=>fs.readFileSync(path.join(root,'test-data/fonts/BKTest-Regular.'+ext));
function inspect(bytes){return new Map(env.inspectWoff2(Uint8Array.from(bytes).buffer));}
function directory(entries,compressed=Buffer.from([1])){
  const bytes=Buffer.concat([Buffer.alloc(48),Buffer.from(entries),compressed]);
  bytes.write('wOF2');bytes.writeUInt32BE(0x10000,4);
  bytes.writeUInt32BE(bytes.length,8);bytes.writeUInt16BE(1,12);
  bytes.writeUInt32BE(compressed.length,20);
  return bytes;
}

test('WOFF2 with transformed outlines preserves exact cmap, name and OS/2 bytes',()=>{
  const rows=inspect(load('woff2')), sfnt=load('ttf');
  for(let i=0;i<sfnt.readUInt16BE(4);i++){
    const p=12+i*16,tag=sfnt.toString('ascii',p,p+4);
    if(!['cmap','name','OS/2'].includes(tag))continue;
    const offset=sfnt.readUInt32BE(p+8),length=sfnt.readUInt32BE(p+12);
    assert.deepEqual(Buffer.from(rows.get(tag)),sfnt.subarray(offset,offset+length),tag);
  }
  assert.equal(rows.has('glyf'),false);
});

test('truncated header, invalid UIntBase128 and unsupported transforms are rejected',()=>{
  assert.throws(()=>inspect(load('woff2').subarray(0,47)),/header/);
  assert.throws(()=>inspect(directory([0,0x80,1])),/UIntBase128/);
  assert.throws(()=>inspect(directory([0x40,1,1])),/transform/);
  assert.throws(()=>{const bytes=load('woff2');bytes.write('ttcf',4);return inspect(bytes)},/header/);
});

test('oversize table declarations and out-of-range compressed data fail before decompression',()=>{
  assert.throws(()=>inspect(directory([0,...env.packBase128(100*1024*1024+1)])),/exceeds 100 MiB/);
  assert.throws(()=>{const bytes=directory([0,1]);bytes.writeUInt32BE(bytes.length,20);return inspect(bytes)},/compressed range/);
});
