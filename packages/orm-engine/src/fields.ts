import type { FieldOption } from '@craft/contract';
import type { FieldDescriptor } from './types';

type BaseOpts = Omit<FieldDescriptor, 'name' | 'label' | 'type'>;
type SelectOpts = Omit<BaseOpts, 'options'>;
type RelationOpts = Omit<BaseOpts, 'relation' | 'inverseName'>;

function buildField(
  type: FieldDescriptor['type'],
  label: string,
  opts: Partial<FieldDescriptor> = {},
): FieldDescriptor {
  return {
    label,
    type,
    ...opts,
  };
}

/**
 * Odoo-inspired declarative field factory (`fields.char`, `fields.many2one`, etc.).
 * Produces single-source descriptors that compile to both MikroORM EntitySchema columns
 * and @craft/contract ModelMetadata fields.
 */
export const fields = {
  char(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('char', label, opts);
  },

  text(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('text', label, opts);
  },

  textarea(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('textarea', label, opts);
  },

  html(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('html', label, opts);
  },

  number(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('number', label, opts);
  },

  integer(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('number', label, opts);
  },

  float(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('number', label, opts);
  },

  monetary(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('monetary', label, opts);
  },

  currency(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('currency', label, opts);
  },

  percentage(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('percentage', label, opts);
  },

  boolean(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('boolean', label, opts);
  },

  date(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('date', label, opts);
  },

  datetime(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('datetime', label, opts);
  },

  select(label: string, options: FieldOption[], opts: SelectOpts = {}): FieldDescriptor {
    return buildField('select', label, { ...opts, options });
  },

  selection(label: string, options: FieldOption[], opts: SelectOpts = {}): FieldDescriptor {
    return buildField('select', label, { ...opts, options });
  },

  status(label: string, options: FieldOption[], opts: SelectOpts = {}): FieldDescriptor {
    return buildField('status', label, { ...opts, options });
  },

  json(label: string, opts: BaseOpts = {}): FieldDescriptor {
    return buildField('json', label, opts);
  },

  many2one(label: string, relation: string, opts: RelationOpts = {}): FieldDescriptor {
    return buildField('many2one', label, {
      showInList: true,
      ...opts,
      relation,
    });
  },

  one2many(
    label: string,
    relation: string,
    inverseName: string,
    opts: RelationOpts = {},
  ): FieldDescriptor {
    return buildField('one2many', label, {
      showInList: false,
      showInKanban: false,
      showInForm: true,
      ...opts,
      relation,
      inverseName,
    });
  },

  many2many(
    label: string,
    relationOrOptions: string | FieldOption[],
    opts: BaseOpts = {},
  ): FieldDescriptor {
    if (Array.isArray(relationOrOptions)) {
      return buildField('many2many', label, {
        showInList: true,
        ...opts,
        options: relationOrOptions,
      });
    }
    return buildField('many2many', label, {
      showInList: true,
      ...opts,
      relation: relationOrOptions,
    });
  },
} as const;
