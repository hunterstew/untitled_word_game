import type * as Party from 'partykit/server'
import type { OpenRoomListing } from '../shared/protocol'

export const DIRECTORY_ROOM_ID = 'list'

export default class DirectoryServer implements Party.Server {
  constructor(readonly room: Party.Room) {}

  async onConnect(conn: Party.Connection) {
    conn.send(JSON.stringify(await this.listings()))
  }

  async onRequest(req: Party.Request) {
    if (this.room.id !== DIRECTORY_ROOM_ID) {
      return new Response('Not found', { status: 404 })
    }
    if (req.method === 'GET') {
      return Response.json(await this.listings())
    }
    if (req.method === 'POST') {
      const listing = (await req.json()) as OpenRoomListing | { code: string; remove: true }
      if ('remove' in listing && listing.remove) {
        await this.room.storage.delete(listing.code)
      } else if ('code' in listing) {
        await this.room.storage.put(listing.code, listing)
      }
      const list = await this.listings()
      this.room.broadcast(JSON.stringify(list))
      return Response.json(list)
    }
    return new Response('Method not allowed', { status: 405 })
  }

  private async listings(): Promise<OpenRoomListing[]> {
    const all = await this.room.storage.list<OpenRoomListing>()
    return [...all.values()].sort((a, b) => a.code.localeCompare(b.code))
  }
}

DirectoryServer satisfies Party.Worker
