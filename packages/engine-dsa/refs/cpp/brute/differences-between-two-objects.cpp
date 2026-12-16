// JavaScript's String(number): the shortest digits that read back to the same double, laid out
// the way JavaScript lays them out (whole numbers without a point, 1e+21, 1e-7, 0.00001).
string jsNumber(double v) {
    if (std::isnan(v)) return "NaN";
    if (std::isinf(v)) return v > 0 ? "Infinity" : "-Infinity";
    if (v == 0) return "0";
    string sign = v < 0 ? "-" : "";
    double a = std::fabs(v);
    char buf[40];
    int p = 1;
    for (; p <= 17; p++) {
        std::snprintf(buf, sizeof buf, "%.*e", p - 1, a);
        if (std::strtod(buf, nullptr) == a) break;
    }
    // buf is d.ddddde±XX: split into the digits and the exponent.
    string s = buf;
    size_t e = s.find('e');
    string mant = s.substr(0, e);
    int exp10 = std::atoi(s.c_str() + e + 1);
    string digits;
    for (char c : mant) if (c != '.') digits += c;
    while (digits.size() > 1 && digits.back() == '0') digits.pop_back();
    int k = (int) digits.size();
    int n = exp10 + 1; // value = 0.digits × 10^n
    if (k <= n && n <= 21) return sign + digits + string(n - k, '0');
    if (0 < n && n <= 21) return sign + digits.substr(0, n) + "." + digits.substr(n);
    if (-6 < n && n <= 0) return sign + "0." + string(-n, '0') + digits;
    string out = sign + digits.substr(0, 1);
    if (k > 1) out += "." + digits.substr(1);
    int ex = n - 1;
    return out + "e" + (ex >= 0 ? "+" : "-") + to_string(ex >= 0 ? ex : -ex);
}


string textDOB(const Json& v) {
    switch (v.kind) {
        case Json::Null: return "null";
        case Json::Bool: return v.b ? "true" : "false";
        case Json::Number: return jsNumber(v.num);
        case Json::String: return "\"" + v.str + "\"";
        case Json::Array: {
            string t = "[";
            for (size_t i = 0; i < v.arr.size(); i++) { if (i > 0) t += ","; t += textDOB(v.arr[i]); }
            return t + "]";
        }
        default: {
            string t = "{";
            for (size_t i = 0; i < v.obj.size(); i++) { if (i > 0) t += ","; t += "\"" + v.obj[i].first + "\":" + textDOB(v.obj[i].second); }
            return t + "}";
        }
    }
}

vector<pair<string, Json>> itemsDOB(const Json& x) {
    if (x.kind == Json::Array) {
        vector<pair<string, Json>> out;
        for (size_t i = 0; i < x.arr.size(); i++) out.push_back({to_string(i), x.arr[i]});
        return out;
    }
    return x.obj;
}

Json diffDOB(const Json& a, const Json& b) {
    if (textDOB(a) == textDOB(b)) return Json::object();
    if (a.kind != b.kind || (a.kind != Json::Object && a.kind != Json::Array)) {
        Json pair = Json::array();
        pair.push(a);
        pair.push(b);
        return pair;
    }
    Json out = Json::object();
    vector<pair<string, Json>> bm = itemsDOB(b);
    for (const auto& kv : itemsDOB(a)) {
        const Json* other = nullptr;
        for (const auto& p : bm) if (p.first == kv.first) other = &p.second;
        if (other == nullptr) continue;
        Json sub = diffDOB(kv.second, *other);
        size_t size = sub.kind == Json::Array ? sub.arr.size() : sub.obj.size();
        if (size > 0) out.set(kv.first, sub);
    }
    return out;
}

Json solve(Json& obj1, Json& obj2) {
    return diffDOB(obj1, obj2);
}
