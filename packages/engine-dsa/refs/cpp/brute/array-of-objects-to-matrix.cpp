vector<string> cols_;

void collect(const Json& v, const string& path) {
    if (v.kind == Json::Object) {
        for (const auto& kv : v.obj) collect(kv.second, path.empty() ? kv.first : path + "." + kv.first);
        return;
    }
    if (v.kind == Json::Array) {
        for (size_t i = 0; i < v.arr.size(); i++) collect(v.arr[i], path.empty() ? to_string(i) : path + "." + to_string(i));
        return;
    }
    if (find(cols_.begin(), cols_.end(), path) == cols_.end()) cols_.push_back(path);
}

Json solve(Json& arr) {
    cols_.clear();
    for (const Json& item : arr.arr) collect(item, "");
    sort(cols_.begin(), cols_.end());
    Json matrix = Json::array();
    Json head = Json::array();
    for (auto& c : cols_) head.push(Json::text(c));
    matrix.push(head);
    for (const Json& item : arr.arr) {
        Json row = Json::array();
        for (auto& col : cols_) {
            const Json* cur = &item;
            size_t start = 0;
            while (cur != nullptr) {
                size_t dot = col.find('.', start);
                string key = col.substr(start, dot == string::npos ? string::npos : dot - start);
                if (cur->kind == Json::Object) cur = cur->get(key);
                else if (cur->kind == Json::Array && !key.empty() && all_of(key.begin(), key.end(), ::isdigit) && stoul(key) < cur->arr.size()) cur = &cur->arr[stoul(key)];
                else cur = nullptr;
                if (dot == string::npos) break;
                start = dot + 1;
            }
            if (cur == nullptr || cur->kind == Json::Object || cur->kind == Json::Array) row.push(Json::text(""));
            else row.push(*cur);
        }
        matrix.push(row);
    }
    return matrix;
}
