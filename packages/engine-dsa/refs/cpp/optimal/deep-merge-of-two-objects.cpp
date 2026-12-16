bool isBox(const Json& x) { return x.kind == Json::Array || x.kind == Json::Object; }

Json mergeInto(Json a, const Json& b) {
    if (!isBox(a) || !isBox(b) || (a.kind == Json::Array) != (b.kind == Json::Array)) return b;
    if (a.kind == Json::Array) {
        for (size_t i = 0; i < b.arr.size(); i++) {
            if (i < a.arr.size()) a.arr[i] = mergeInto(a.arr[i], b.arr[i]);
            else a.arr.push_back(b.arr[i]);
        }
        return a;
    }
    for (const auto& kv : b.obj) {
        const Json* mine = a.get(kv.first);
        if (mine != nullptr) {
            Json merged = mergeInto(*mine, kv.second);
            a.set(kv.first, merged);
        } else {
            a.set(kv.first, kv.second);
        }
    }
    return a;
}

Json solve(Json& obj1, Json& obj2) {
    return mergeInto(obj1, obj2);
}
