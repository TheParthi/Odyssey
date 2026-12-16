static void writeUNB(string& b, const Json& v) {
    switch (v.kind) {
        case Json::Null: b += "null"; return;
        case Json::Bool: b += v.b ? "true" : "false"; return;
        case Json::Number: { char buf[40]; snprintf(buf, sizeof buf, "%.17g", v.num); b += buf; return; }
        case Json::String:
            b += '"';
            for (char c : v.str) { if (c == '"' || c == '\\') b += '\\'; b += c; }
            b += '"';
            return;
        case Json::Array:
            b += '[';
            for (size_t i = 0; i < v.arr.size(); i++) { if (i > 0) b += ','; writeUNB(b, v.arr[i]); }
            b += ']';
            return;
        case Json::Object:
            b += '{';
            for (size_t i = 0; i < v.obj.size(); i++) {
                if (i > 0) b += ',';
                writeUNB(b, Json::text(v.obj[i].first));
                b += ':';
                writeUNB(b, v.obj[i].second);
            }
            b += '}';
            return;
    }
}

static string readStrUNB(const string& t, size_t& at) {
    string out;
    at++;
    while (t[at] != '"') {
        if (t[at] == '\\') at++;
        out += t[at++];
    }
    at++;
    return out;
}

static Json readUNB(const string& t, size_t& at) {
    char c = t[at];
    if (c == '{') {
        Json m = Json::object();
        at++;
        if (t[at] == '}') { at++; return m; }
        while (true) {
            string k = readStrUNB(t, at);
            at++;
            m.obj.push_back({k, readUNB(t, at)});
            if (t[at++] == '}') return m;
        }
    }
    if (c == '[') {
        Json l = Json::array();
        at++;
        if (t[at] == ']') { at++; return l; }
        while (true) {
            l.arr.push_back(readUNB(t, at));
            if (t[at++] == ']') return l;
        }
    }
    if (c == '"') return Json::text(readStrUNB(t, at));
    if (t.compare(at, 4, "null") == 0) { at += 4; return Json::null(); }
    if (t.compare(at, 4, "true") == 0) { at += 4; return Json::boolean(true); }
    if (t.compare(at, 5, "false") == 0) { at += 5; return Json::boolean(false); }
    size_t start = at;
    while (at < t.size() && string("+-0123456789.eEinfINFa").find(t[at]) != string::npos) at++;
    return Json::number(strtod(t.substr(start, at - start).c_str(), nullptr));
}

Json solve(Json& obj) {
    string text;
    writeUNB(text, obj);
    string fixed;
    const string pat = "\"<undefined>\"";
    for (size_t i = 0; i < text.size();) {
        if (text.compare(i, pat.size(), pat) == 0) { fixed += "null"; i += pat.size(); }
        else fixed += text[i++];
    }
    size_t at = 0;
    return readUNB(fixed, at);
}
