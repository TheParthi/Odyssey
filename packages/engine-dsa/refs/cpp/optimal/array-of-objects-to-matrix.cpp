set<string> seen;

void walk(const Json& v, const string& path, vector<pair<string, Json>>& row) {
    if (v.kind == Json::Object) {
        for (const auto& kv : v.obj) walk(kv.second, path.empty() ? kv.first : path + "." + kv.first, row);
        return;
    }
    if (v.kind == Json::Array) {
        for (size_t i = 0; i < v.arr.size(); i++) {
            string k = to_string(i);
            walk(v.arr[i], path.empty() ? k : path + "." + k, row);
        }
        return;
    }
    row.push_back({path, v});
    seen.insert(path);
}

Json solve(Json& arr) {
    vector<vector<pair<string, Json>>> flat;
    for (const Json& item : arr.arr) {
        vector<pair<string, Json>> row;
        walk(item, "", row);
        flat.push_back(row);
    }
    // Keys sort as JavaScript's default sort does; they are ASCII here, where bytes and UTF-16 agree.
    vector<string> cols(seen.begin(), seen.end());
    Json matrix = Json::array();
    Json head = Json::array();
    for (const string& c : cols) head.push(Json::text(c));
    matrix.push(head);
    for (const auto& r : flat) {
        Json line = Json::array();
        for (const string& c : cols) {
            const Json* found = nullptr;
            for (const auto& p : r) if (p.first == c) found = &p.second;
            line.push(found != nullptr ? *found : Json::text(""));
        }
        matrix.push(line);
    }
    return matrix;
}
