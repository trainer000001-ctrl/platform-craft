import type { One2manyCommand } from '@craft/contract';

/**
 * Odoo `odoo/orm/commands.py` Command codes and helpers supporting both
 * object-style commands (`{ op, id, values }`) and Odoo tuple triples (`[0..6, id, arg]`).
 */
export const CommandCode = {
  CREATE: 0,
  UPDATE: 1,
  DELETE: 2,
  UNLINK: 3,
  LINK: 4,
  CLEAR: 5,
  SET: 6,
} as const;

export type CommandTuple =
  | [0, 0 | string | undefined, Record<string, unknown>]
  | [1, string, Record<string, unknown>]
  | [2, string, 0 | undefined]
  | [3, string, 0 | undefined]
  | [4, string, 0 | undefined]
  | [5, 0 | undefined, 0 | undefined]
  | [6, 0 | undefined, string[]];

export type RelationCommandInput =
  | One2manyCommand
  | {
      op: 'unlink' | 'link' | 'clear' | 'set';
      id?: string;
      ids?: string[];
      values?: Record<string, unknown>;
    }
  | CommandTuple;

export interface NormalizedRelationCommand {
  op: 'create' | 'update' | 'delete' | 'unlink' | 'link' | 'clear' | 'set';
  id?: string;
  ids?: string[];
  values?: Record<string, unknown>;
}

export const Command = {
  CREATE: CommandCode.CREATE,
  UPDATE: CommandCode.UPDATE,
  DELETE: CommandCode.DELETE,
  UNLINK: CommandCode.UNLINK,
  LINK: CommandCode.LINK,
  CLEAR: CommandCode.CLEAR,
  SET: CommandCode.SET,

  create(values: Record<string, unknown>): CommandTuple {
    return [CommandCode.CREATE, 0, values];
  },
  update(id: string, values: Record<string, unknown>): CommandTuple {
    return [CommandCode.UPDATE, id, values];
  },
  delete(id: string): CommandTuple {
    return [CommandCode.DELETE, id, 0];
  },
  unlink(id: string): CommandTuple {
    return [CommandCode.UNLINK, id, 0];
  },
  link(id: string): CommandTuple {
    return [CommandCode.LINK, id, 0];
  },
  clear(): CommandTuple {
    return [CommandCode.CLEAR, 0, 0];
  },
  set(ids: string[]): CommandTuple {
    return [CommandCode.SET, 0, ids];
  },
} as const;

export function normalizeRelationCommands(
  commands: RelationCommandInput[],
): NormalizedRelationCommand[] {
  const out: NormalizedRelationCommand[] = [];
  for (const cmd of commands) {
    if (Array.isArray(cmd)) {
      const [code, idArg, payloadArg] = cmd;
      switch (code) {
        case CommandCode.CREATE:
          out.push({
            op: 'create',
            values: (payloadArg && typeof payloadArg === 'object' ? payloadArg : {}) as Record<string, unknown>,
          });
          break;
        case CommandCode.UPDATE:
          out.push({
            op: 'update',
            id: String(idArg),
            values: (payloadArg && typeof payloadArg === 'object' ? payloadArg : {}) as Record<string, unknown>,
          });
          break;
        case CommandCode.DELETE:
          out.push({ op: 'delete', id: String(idArg) });
          break;
        case CommandCode.UNLINK:
          out.push({ op: 'unlink', id: String(idArg) });
          break;
        case CommandCode.LINK:
          out.push({ op: 'link', id: String(idArg) });
          break;
        case CommandCode.CLEAR:
          out.push({ op: 'clear' });
          break;
        case CommandCode.SET:
          out.push({
            op: 'set',
            ids: Array.isArray(payloadArg) ? payloadArg.map(String) : [],
          });
          break;
      }
      continue;
    }

    if (cmd && typeof cmd === 'object' && 'op' in cmd) {
      out.push({
        op: cmd.op,
        id: 'id' in cmd ? cmd.id : undefined,
        ids: 'ids' in cmd ? cmd.ids : undefined,
        values: 'values' in cmd ? cmd.values : undefined,
      });
    }
  }
  return out;
}

export function applyMany2manyCommands(
  currentIds: string[],
  rawCommands: RelationCommandInput[],
): string[] {
  const cmds = normalizeRelationCommands(rawCommands);
  let set = new Set(currentIds.map(String));

  for (const c of cmds) {
    if (c.op === 'clear') {
      set = new Set();
    } else if (c.op === 'set') {
      set = new Set((c.ids ?? []).map(String));
    } else if (c.op === 'link' && c.id) {
      set.add(String(c.id));
    } else if ((c.op === 'unlink' || c.op === 'delete') && c.id) {
      set.delete(String(c.id));
    }
  }

  return Array.from(set);
}
