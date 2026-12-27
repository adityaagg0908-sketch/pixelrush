import {DatabaseSync} from 'node:sqlite'

// Each request evaluates the existing D1 rules against only its own room.
// No local database or process memory is used to persist sessions.
export function roomDB(schema, game, code, snapshot) {
  const mem = new DatabaseSync(':memory:')
  const race = game === 21
  const table = race ? 'races' : 'duel_rooms'
  try {
    mem.exec(schema)
    if (snapshot) {
      const r = snapshot.room
      if (race) {
        mem.prepare('INSERT INTO races VALUES(?,?,?)').run(code,r.created,r.start)
        const driver = mem.prepare('INSERT INTO drivers VALUES(?,?,?,?,?,?,?,?)')
        for (const d of snapshot.drivers)
          driver.run(code,d.seat,d.ticket,d.seen,d.dist,d.lane,d.speed,d.finish)
      } else {
        mem.prepare('INSERT INTO duel_rooms VALUES(?,?,?,?,?,?,?,?,?,?)')
          .run(code,game,r.created,r.host,r.guest,r.seen1,r.seen2,r.start,r.revision,r.state)
      }
    }
    const DB = {
      prepare(sql) {
        const stmt = mem.prepare(sql)
        return {bind(...args) {return {
          first:()=>stmt.get(...args), run:()=>stmt.run(...args), results:()=>stmt.all(...args)
        }}}
      },
      batch(items) {return items.map(item=>({results:item.results()}))}
    }
    const before = mem.prepare('SELECT total_changes() AS n').get().n
    return {
      DB,
      close:()=>mem.close(),
      changed:()=>mem.prepare('SELECT total_changes() AS n').get().n !== before,
      snapshot() {
        const room = mem.prepare('SELECT * FROM '+table).get()
        if (!room) return null
        delete room.code
        const drivers = race ? mem.prepare('SELECT seat,ticket,seen,dist,lane,speed,finish FROM drivers ORDER BY seat').all() : []
        return {room,drivers}
      }
    }
  } catch (error) {
    mem.close()
    throw error
  }
}
