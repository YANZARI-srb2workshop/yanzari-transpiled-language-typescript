export type LuaString = {
  // "name"
  content: string;
  size: number;
  is_null: false;
};
export type LuaIdentifier = LuaString; // name
export type LuaNumber = LuaString; // 1
/* Functions & Threads & Operators, etc... Soon */
export type LuaNil = {
  is_null: true;
}; // nil
export type LuaBoolean = boolean; // true
export type LuaTableKey =
  LuaString | LuaIdentifier | LuaNumber | LuaTable | LuaUserdata | LuaBoolean;
export type LuaTableValue = LuaTableKey | LuaNil;
export type LuaTable = Map<LuaTableKey, LuaTableValue>; // {}
export type LuaAny = LuaTableValue;
export type LuaUserdata = Map<LuaAny, LuaAny>; // player
