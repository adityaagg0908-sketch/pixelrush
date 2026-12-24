import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'

// In-memory database for dev and test runs. Always use real migration files.
export function testDB(){
 const mem=new DatabaseSync(':memory:')
 mem.exec('PRAGMA foreign_keys=ON')
 for(const file of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort()){
   mem.exec(readFileSync('drizzle/'+file,'utf8'))
 }
 const DB={
  prepare(q){
   const stmt=mem.prepare(q)
   return {bind(...v){return {first:()=>stmt.get(...v),run:()=>stmt.run(...v),results:()=>stmt.all(...v)}}}
  },
  batch(seq){
   mem.exec('BEGIN')
   try{
     const result=seq.map(s=>({results:s.results()}))
     mem.exec('COMMIT')
     return result
   }catch(error){mem.exec('ROLLBACK');throw error}
  }
 }
 return {mem,DB}
}
