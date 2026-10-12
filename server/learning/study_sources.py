"""Read and validate a whole bounded source batch before any destination inserts."""
import sqlite3


class SourceReadError(RuntimeError):
    pass


def read_source_batches(role, source, tables, cursors, batch, legacy_reader=None):
    prepared = []
    table = '<schema>'
    try:
        available = {row[0] for row in source.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        for table in tables:
            if table not in available:
                raise SourceReadError('Missing source schema: ' + role + '.' + table)
            key = role + ':' + table
            cursor = cursors.get(key, 0)
            safe = table.replace('"', '""')
            rows = (legacy_reader(source, table, cursor, batch) if legacy_reader
                    else source.execute(f'SELECT rowid AS _study_rowid,* FROM "{safe}" WHERE rowid>? ORDER BY rowid LIMIT ?', (cursor, batch)).fetchall())
            prepared.append((table, key, cursor, rows))
    except (sqlite3.Error, UnicodeError) as error:
        raise SourceReadError(role + '.' + table + ': ' + str(error)) from error
    return prepared
