static Json mergeDMB(const Json& a, const Json& b) {
    auto kindOf = [](const Json& x) { return x.kind == Json::Array ? 1 : x.kind == Json::Object ? 2 : 0; };
    int ka = kindOf(a), kb = kindOf(b);
    if (ka != kb || ka == 0) return b;
    if (ka == 1) {
        Json out = Json::array();
        for (size_t i = 0; i < a.arr.size(); i++) {
            bool found = false;
            for (size_t j = 0; j < b.arr.size(); j++) if (j == i) found = true;
            out.arr.push_back(found ? mergeDMB(a.arr[i], b.arr[i]) : a.arr[i]);
        }
        for (size_t j = a.arr.size(); j < b.arr.size(); j++) out.arr.push_back(b.arr[j]);
        return out;
    }
    Json out = Json::object();
    for (const auto& kv : a.obj) {
        const Json* other = nullptr;
        for (const auto& p : b.obj) if (p.first == kv.first) other = &p.second;
        out.obj.push_back({kv.first, other ? mergeDMB(kv.second, *other) : kv.second});
    }
    for (const auto& p : b.obj) {
        bool inA = false;
        for (const auto& kv : a.obj) if (kv.first == p.first) inA = true;
        if (!inA) out.obj.push_back(p);
    }
    return out;
}

Json solve(Json& obj1, Json& obj2) {
    return mergeDMB(obj1, obj2);
}
