string quoteText(const string& s) {
    string out = "\"";
    for (char c : s) {
        if (c == '"' || c == '\\') { out += '\\'; out += c; }
        else if ((unsigned char)c < 0x20) { char buf[8]; snprintf(buf, sizeof buf, "\\u%04x", c); out += buf; }
        else out += c;
    }
    return out + "\"";
}

string canon(const Json& x) {
    switch (x.kind) {
        case Json::Null: return "null";
        case Json::Bool: return x.b ? "true" : "false";
        case Json::Number: {
            // JavaScript has one number type: 1 and 1.0 are written the same way.
            char buf[32];
            snprintf(buf, sizeof buf, "%.17g", x.num == 0 ? 0.0 : x.num);
            return buf;
        }
        case Json::String: return quoteText(x.str);
        case Json::Array: {
            vector<string> items;
            for (const Json& item : x.arr) items.push_back(canon(item));
            string out = "[";
            for (size_t i = 0; i < items.size(); i++) out += (i ? "," : "") + items[i];
            return out + "]";
        }
        case Json::Object: {
            vector<string> keys;
            for (const auto& kv : x.obj) keys.push_back(kv.first);
            sort(keys.begin(), keys.end());
            vector<string> parts;
            for (const string& key : keys) parts.push_back(quoteText(key) + ":" + canon(*x.get(key)));
            string out = "{";
            for (size_t i = 0; i < parts.size(); i++) out += (i ? "," : "") + parts[i];
            return out + "}";
        }
    }
    return "";
}

Json solve(Json& o1, Json& o2) {
    string left = canon(o1);
    string right = canon(o2);
    return Json::boolean(left == right);
}
