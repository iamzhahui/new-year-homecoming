"""Pack Blender's static GLB in place using glTF KHR_mesh_quantization.
Keep the editable source full precision and the cast's joint buffers in floats.
No decoder script or separate texture file is needed on the client.
"""
import json
import struct
import numpy as np

def packed_glb(data):
    magic,version,length,jlen,jtype=struct.unpack_from("<4s3I4s",data)
    assert (magic,version,length,jtype)==(b"glTF",2,len(data),b"JSON")
    doc=json.loads(data[20:20+jlen])
    binary=data[28+jlen:]
    raw=bytearray()
    views=doc["bufferViews"]
    acc=doc["accessors"]
    assert len(views)==len(acc) and len({a["bufferView"] for a in acc})==len(views)
    extension="KHR_mesh_quantization"
    doc.setdefault("extensionsUsed",[]).append(extension)
    doc.setdefault("extensionsRequired",[]).append(extension)
    attrs={}
    for node in doc["nodes"]:
        if "mesh" not in node:continue
        assert "scale" not in node and "rotation" not in node
        primitives=doc["meshes"][node["mesh"]]["primitives"]
        assert len(primitives)==1
        geometry=primitives[0]["attributes"]
        pos=acc[geometry["POSITION"]]
        extent=max(.001,max(abs(x) for x in pos["min"]+pos["max"]))
        # Uniform node scale preserves inverse transpose normals. Coordinates
        # stay relative to their original pivots (important for the teapot).
        node["scale"]=[extent]*3
        for semantic,index in geometry.items():
            if index in attrs:assert attrs[index][0]==semantic
            attrs[index]=(semantic,extent)
    def align(chunk):
        return (-len(chunk))%4
    for index,a in enumerate(acc):
        view=views[a["bufferView"]]
        assert not view.get("byteStride") and not a.get("byteOffset")
        p=view.get("byteOffset",0)
        chunk=binary[p:p+view["byteLength"]]
        attr,scale=attrs.get(index,(None,1))
        if attr in ("POSITION","NORMAL"):
            assert a["componentType"]==5126 and a["type"]=="VEC3"
            vertex=attr=="POSITION"
            source=np.frombuffer(chunk,dtype="<f4").reshape((-1,3))
            assert len(source)==a["count"]
            values=source.astype("float64")/(scale if vertex else 1)
            packed=np.zeros((len(source),4),dtype="<i2" if vertex else "i1")
            packed[:,:3]=np.round(np.clip(values,-1,1)*(32767 if vertex else 127))
            a.update({"componentType":5122 if vertex else 5120,"normalized":True})
            if vertex:
                a["min"]=packed[:,:3].min(axis=0).tolist()
                a["max"]=packed[:,:3].max(axis=0).tolist()
            # glTF vertex elements must be aligned to four bytes.
            view["byteStride"]=8 if vertex else 4
            chunk=packed.tobytes()
        elif attr=="COLOR_0":
            assert a["componentType"]==5123 and a.get("normalized")
            # Keep additional shadow values for polished dark timber.
            values=np.frombuffer(chunk,dtype="<u2").astype("float32")/65535.
            weights=np.round(np.sqrt(values)*511)/511
            chunk=np.rint(weights*weights*65535).astype("<u2").tobytes()
        raw.extend(bytes(align(raw)))
        view.update({"byteLength":len(chunk),"byteOffset":len(raw)})
        raw.extend(chunk)
    doc["buffers"][0]["byteLength"]=len(raw)
    raw.extend(bytes(align(raw)))
    meta=json.dumps(doc,separators=(",",":")).encode()
    meta+=b" "*align(meta)
    header=struct.pack("<4s3I4s",magic,2,28+len(meta)+len(raw),len(meta),b"JSON")
    return header+meta+struct.pack("<I4s",len(raw),b"BIN\x00")+raw
