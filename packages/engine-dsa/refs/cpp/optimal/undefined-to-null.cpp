Json fix(const Json& value) {
    if (value.kind == Json::String && value.str == "<undefined>") return Json::null();
    if (value.kind == Json::Array) {
        Json out = Json::array();
        for (const Json& x : value.arr) out.push(fix(x));
        return out;
    }
    if (value.kind == Json::Object) {
        Json out = Json::object();
        for (const auto& kv : value.obj) out.set(kv.first, fix(kv.second));
        return out;
    }
    return value;
}

Json solve(Json& obj) {
    return fix(obj);
}
