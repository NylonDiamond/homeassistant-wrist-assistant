"""The panel's gzip copies (``_write_gzip_siblings`` in complication_panel.py).

The function is pulled out of the module by name, so the test needs no Home
Assistant install.
"""

from __future__ import annotations

import ast
import gzip
import logging
import os
from pathlib import Path

_MODULE = (
    Path(__file__).resolve().parents[1]
    / "custom_components"
    / "wrist_assistant"
    / "complication_panel.py"
)


def _load():
    tree = ast.parse(_MODULE.read_text())
    node = next(
        n for n in tree.body
        if isinstance(n, ast.FunctionDef) and n.name == "_write_gzip_siblings"
    )
    namespace = {
        "Path": Path, "gzip": gzip, "os": os,
        "_LOGGER": logging.getLogger("test"),
    }
    exec(compile(ast.Module(body=[node], type_ignores=[]), str(_MODULE), "exec"), namespace)
    return namespace["_write_gzip_siblings"]


def test_every_script_gets_a_matching_gzip_copy(tmp_path) -> None:
    write = _load()
    (tmp_path / "chunks").mkdir()
    entry = tmp_path / "wrist-assistant-panel.js"
    chunk = tmp_path / "chunks" / "chunk-AAAA.js"
    entry.write_text("console.log('entry');" * 100)
    chunk.write_text("export const a = 1;" * 100)
    (tmp_path / "symbol-icons.json.gz").write_bytes(b"left alone")

    assert write(tmp_path) == 2
    for script in (entry, chunk):
        packed = script.with_name(script.name + ".gz")
        assert gzip.decompress(packed.read_bytes()) == script.read_bytes()
        assert packed.stat().st_mtime_ns == script.stat().st_mtime_ns
    assert (tmp_path / "symbol-icons.json.gz").read_bytes() == b"left alone"

    # Nothing changed: nothing is written again.
    assert write(tmp_path) == 0


def test_a_rebuilt_entry_is_compressed_again(tmp_path) -> None:
    write = _load()
    entry = tmp_path / "wrist-assistant-panel.js"
    entry.write_text("old")
    write(tmp_path)
    entry.write_text("new build")
    stat = entry.stat()
    os.utime(entry, ns=(stat.st_atime_ns, stat.st_mtime_ns + 1_000_000_000))
    assert write(tmp_path) == 1
    assert gzip.decompress((tmp_path / "wrist-assistant-panel.js.gz").read_bytes()) == b"new build"


def test_a_copy_whose_script_is_gone_is_removed(tmp_path) -> None:
    write = _load()
    (tmp_path / "chunks").mkdir()
    stale = tmp_path / "chunks" / "chunk-GONE.js.gz"
    stale.write_bytes(gzip.compress(b"old chunk"))
    write(tmp_path)
    assert not stale.exists()
