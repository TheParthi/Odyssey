bool sameJson(const Json& a, const Json& b) {
    if (a.kind != b.kind) return false;
    switch (a.kind) {
        case Json::Null: return true;
        case Json::Bool: return a.b == b.b;
        // JavaScript has one number type: 1.0 and 1 are the same value.
        case Json::Number: return a.num == b.num;
        case Json::String: return a.str == b.str;
        case Json::Array:
            if (a.arr.size() != b.arr.size()) return false;
            for (size_t i = 0; i < a.arr.size(); i++) if (!sameJson(a.arr[i], b.arr[i])) return false;
            return true;
        case Json::Object:
            if (a.obj.size() != b.obj.size()) return false;
            for (const auto& kv : a.obj) {
                const Json* other = b.get(kv.first);
                if (other == nullptr || !sameJson(kv.second, *other)) return false;
            }
            return true;
    }
    return false;
}

Json solve(Json& o1, Json& o2) {
    return Json::boolean(sameJson(o1, o2));
}
