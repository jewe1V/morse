export const STORAGE_KEY='azbuka-morse.settings.v1';
export class LocalDatabase {
  private db?: Promise<IDBDatabase>;
  available=true;
  private open() {
    this.db ??= new Promise<IDBDatabase>((resolve,reject)=>{
      const request=indexedDB.open('azbuka-morse',1);
      request.onupgradeneeded=()=>{ request.result.createObjectStore('documents'); request.result.createObjectStore('sessions',{keyPath:'id',autoIncrement:true}); };
      request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error);
    });
    return this.db;
  }
  async get<T>(key:string):Promise<T|undefined> { try { const db=await this.open(); return await new Promise<T|undefined>((resolve,reject)=>{const r=db.transaction('documents').objectStore('documents').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);}); } catch { this.available=false; return undefined; } }
  async put(key:string,value:unknown) { return this.write('documents',value,key); }
  async add(value:unknown) { return this.write('sessions',value); }
  private async write(store:string,value:unknown,key?:string) { try { const db=await this.open(); await new Promise<void>((resolve,reject)=>{const tx=db.transaction(store,'readwrite');const os=tx.objectStore(store);key===undefined?os.add(value):os.put(value,key);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);}); return true; } catch {this.available=false;return false;} }
  async sessions():Promise<any[]> { try {const db=await this.open();return await new Promise((resolve,reject)=>{const r=db.transaction('sessions').objectStore('sessions').getAll();r.onsuccess=()=>resolve(r.result.reverse().slice(0,50));r.onerror=()=>reject(r.error);});}catch{this.available=false;return [];} }
}
