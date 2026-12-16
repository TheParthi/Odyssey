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

string parts;

void write(const Json& v) {
    switch (v.kind) {
        case Json::Null: parts += "null"; return;
        case Json::Bool: parts += v.b ? "true" : "false"; return;
        case Json::Number: parts += jsNumber(v.num); return;
        case Json::String: parts += "\"" + v.str + "\""; return;
        case Json::Array:
            parts += "[";
            for (size_t i = 0; i < v.arr.size(); i++) {
                if (i > 0) parts += ",";
                write(v.arr[i]);
            }
            parts += "]";
            return;
        case Json::Object:
            parts += "{";
            for (size_t i = 0; i < v.obj.size(); i++) {
                if (i > 0) parts += ",";
                parts += "\"" + v.obj[i].first + "\":";
                write(v.obj[i].second);
            }
            parts += "}";
            return;
    }
}

Json solve(Json& value) {
    parts.clear();
    write(value);
    return Json::text(parts);
}
