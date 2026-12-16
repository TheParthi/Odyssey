// Each reader returns the value and a new copy of the text left after it.
string trimStart(const string& s) {
    size_t i = 0;
    while (i < s.size() && isspace((unsigned char)s[i])) i++;
    return s.substr(i);
}

pair<Json, string> readObject(const string& s);
pair<Json, string> readArray(const string& s);

pair<Json, string> readValue(const string& s) {
    string t = trimStart(s);
    if (t[0] == '{') return readObject(t.substr(1));
    if (t[0] == '[') return readArray(t.substr(1));
    if (t[0] == '"') {
        size_t end = t.find('"', 1);
        return { Json::text(t.substr(1, end - 1)), t.substr(end + 1) };
    }
    if (t.rfind("true", 0) == 0) return { Json::boolean(true), t.substr(4) };
    if (t.rfind("false", 0) == 0) return { Json::boolean(false), t.substr(5) };
    if (t.rfind("null", 0) == 0) return { Json::null(), t.substr(4) };
    size_t k = 0;
    while (k < t.size() && string("0123456789.eE+-").find(t[k]) != string::npos) k++;
    return { Json::number(strtod(t.substr(0, k).c_str(), nullptr)), t.substr(k) };
}

pair<Json, string> readArray(const string& s) {
    Json arr = Json::array();
    string rest = trimStart(s);
    if (rest[0] == ']') return { arr, rest.substr(1) };
    while (true) {
        auto [v, after] = readValue(rest);
        arr.push(v);
        rest = trimStart(after);
        if (rest[0] == ']') return { arr, rest.substr(1) };
        rest = rest.substr(1);
    }
}

pair<Json, string> readObject(const string& s) {
    Json obj = Json::object();
    string rest = trimStart(s);
    if (rest[0] == '}') return { obj, rest.substr(1) };
    while (true) {
        auto [key, afterKey] = readValue(rest);
        auto [v, after] = readValue(trimStart(afterKey).substr(1));
        obj.set(key.str, v);
        rest = trimStart(after);
        if (rest[0] == '}') return { obj, rest.substr(1) };
        rest = rest.substr(1);
    }
}

Json solve(Json& str) {
    return readValue(str.str).first;
}
