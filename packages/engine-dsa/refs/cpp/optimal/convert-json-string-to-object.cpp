// One open container: its value (an array or an object) and the key waiting for a value.
struct Open {
    Json box;
    bool hasKey = false;
    string key;
};

vector<Open> open_;
Json result_;

void attach(const Json& v) {
    if (open_.empty()) { result_ = v; return; }
    Open& top = open_.back();
    if (top.box.kind == Json::Array) { top.box.arr.push_back(v); return; }
    top.box.set(top.key, v);
    top.hasKey = false;
}

Json solve(Json& str) {
    const string& s = str.str;
    open_.clear();
    result_ = Json::null();
    size_t i = 0;
    while (i < s.size()) {
        char c = s[i];
        if (c == '{') { Open o; o.box = Json::object(); open_.push_back(o); i++; }
        else if (c == '[') { Open o; o.box = Json::array(); open_.push_back(o); i++; }
        else if (c == '}' || c == ']') { Json done = open_.back().box; open_.pop_back(); attach(done); i++; }
        else if (c == '"') {
            size_t j = s.find('"', i + 1);
            string text = s.substr(i + 1, j - i - 1);
            if (!open_.empty() && open_.back().box.kind == Json::Object && !open_.back().hasKey) {
                open_.back().key = text;
                open_.back().hasKey = true;
            } else attach(Json::text(text));
            i = j + 1;
        }
        else if (c == 't') { attach(Json::boolean(true)); i += 4; }
        else if (c == 'f') { attach(Json::boolean(false)); i += 5; }
        else if (c == 'n') { attach(Json::null()); i += 4; }
        else if (c == '-' || (c >= '0' && c <= '9')) {
            size_t j = i + 1;
            while (j < s.size() && std::strchr("0123456789.eE+-", s[j]) != nullptr) j++;
            attach(Json::number(std::strtod(s.substr(i, j - i).c_str(), nullptr)));
            i = j;
        }
        else i++;
    }
    return result_;
}
