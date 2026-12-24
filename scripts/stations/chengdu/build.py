"""From the station root: Blender -b -t 2 --factory-startup --python-exit-code 1 -P scripts/stations/chengdu/build.py -- main garden grove players"""
from pathlib import Path
import sys
import importlib

sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.dont_write_bytecode=True
from craft import reset, write
names=sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else ["main","garden","grove","players"]
for name in names:
    module={"main":"jinli","garden":"parks","grove":"parks","players":"actors"}[name]
    reset(20270206+len(name))
    getattr(importlib.import_module(module),name)()
    write(name)
