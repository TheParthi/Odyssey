// An array is read as an object from its index to its element, as the listing does.
vector<pair<string, Json>> items(const Json& x) {
    if (x.kind == Json::Array) {
        vector<pair<string, Json>> out;
        for (size_t i = 0; i < x.arr.size(); i++) out.push_back({to_string(i), x.arr[i]});
        return out;
    }
    return x.obj;
}

bool same(const Json& a, const Json& b) {
    if (a.kind == Json::Null) return true;
    if (a.kind == Json::Bool) return a.b == b.b;
    if (a.kind == Json::Number) return a.num == b.num;
    return a.str == b.str;
}

Json diff(const Json& a, const Json& b) {
    if (a.kind != b.kind) {
        Json pair = Json::array();
        pair.push(a);
        pair.push(b);
        return pair;
    }
    if (a.kind != Json::Array && a.kind != Json::Object) {
        if (same(a, b)) return Json::object();
        Json pair = Json::array();
        pair.push(a);
        pair.push(b);
        return pair;
    }
    vector<pair<string, Json>> bm = items(b);
    Json out = Json::object();
    for (const auto& kv : items(a)) {
        const Json* other = nullptr;
        for (const auto& p : bm) if (p.first == kv.first) { other = &p.second; break; }
        if (other == nullptr) continue;
        Json sub = diff(kv.second, *other);
        size_t size = sub.kind == Json::Array ? sub.arr.size() : sub.obj.size();
        if (size > 0) out.set(kv.first, sub);
    }
    return out;
}

Json solve(Json& obj1, Json& obj2) {
    return diff(obj1, obj2);
}
