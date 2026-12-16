/**
 * A JSON value type for C++ and Java, for problems whose values are arbitrary JSON (deep-merge,
 * json-deep-equal …). Python uses its own dict/list/str/int/float/bool/None.
 * - C++: `Json` (shown to the learner): kind, b, num, str, arr, obj (key order kept) and helpers.
 * - Java: plain `Object`: LinkedHashMap<String, Object>, ArrayList<Object>, String, Long (whole
 *   numbers) or Double, Boolean, null. Returning arrays, other Lists/Maps and other Numbers works too.
 * Numbers print as JavaScript would: whole numbers without a decimal point, infinities as 1e999.
 */

/** The C++ type, put in the prelude before the learner's code. */
export const CPP_JSON_TYPE = String.raw`struct Json {
    enum Kind { Null, Bool, Number, String, Array, Object };
    Kind kind = Null;
    bool b = false;
    double num = 0;
    string str;
    vector<Json> arr;
    vector<pair<string, Json>> obj; // keys in order
    Json() {}
    static Json null() { return Json(); }
    static Json boolean(bool v) { Json j; j.kind = Bool; j.b = v; return j; }
    static Json number(double v) { Json j; j.kind = Number; j.num = v; return j; }
    static Json text(const string& v) { Json j; j.kind = String; j.str = v; return j; }
    static Json array() { Json j; j.kind = Array; return j; }
    static Json object() { Json j; j.kind = Object; return j; }
    bool isNull() const { return kind == Null; }
    bool has(const string& k) const { for (auto& p : obj) if (p.first == k) return true; return false; }
    const Json* get(const string& k) const { for (auto& p : obj) if (p.first == k) return &p.second; return nullptr; }
    Json& set(const string& k, const Json& v) { kind = Object; for (auto& p : obj) if (p.first == k) { p.second = v; return p.second; } obj.push_back({k, v}); return obj.back().second; }
    void push(const Json& v) { kind = Array; arr.push_back(v); }
};`;

/** Reader and writer, inside namespace odyssey_io. */
export const CPP_JSON_IO = String.raw`inline Json json_parse(const std::string& s, std::size_t& i);
inline void json_ws(const std::string& s, std::size_t& i) { while (i < s.size() && (s[i] == ' ' || s[i] == '\n' || s[i] == '\r' || s[i] == '\t')) i++; }
inline void json_utf8(std::string& out, unsigned cp) {
  if (cp < 0x80) out += static_cast<char>(cp);
  else if (cp < 0x800) { out += static_cast<char>(0xC0 | (cp >> 6)); out += static_cast<char>(0x80 | (cp & 0x3F)); }
  else if (cp < 0x10000) { out += static_cast<char>(0xE0 | (cp >> 12)); out += static_cast<char>(0x80 | ((cp >> 6) & 0x3F)); out += static_cast<char>(0x80 | (cp & 0x3F)); }
  else { out += static_cast<char>(0xF0 | (cp >> 18)); out += static_cast<char>(0x80 | ((cp >> 12) & 0x3F)); out += static_cast<char>(0x80 | ((cp >> 6) & 0x3F)); out += static_cast<char>(0x80 | (cp & 0x3F)); }
}
inline std::string json_str(const std::string& s, std::size_t& i) {
  std::string out; i++;
  while (i < s.size() && s[i] != '"') {
    char c = s[i++];
    if (c != '\\') { out += c; continue; }
    char e = s[i++];
    if (e == 'n') out += '\n'; else if (e == 't') out += '\t'; else if (e == 'r') out += '\r'; else if (e == 'b') out += '\b'; else if (e == 'f') out += '\f';
    else if (e == 'u') {
      unsigned cp = static_cast<unsigned>(std::stoul(s.substr(i, 4), nullptr, 16)); i += 4;
      if (cp >= 0xD800 && cp < 0xDC00 && i + 6 <= s.size() && s[i] == '\\' && s[i + 1] == 'u') { unsigned lo = static_cast<unsigned>(std::stoul(s.substr(i + 2, 4), nullptr, 16)); i += 6; cp = 0x10000 + ((cp - 0xD800) << 10) + (lo - 0xDC00); }
      json_utf8(out, cp);
    } else out += e;
  }
  i++;
  return out;
}
inline Json json_parse(const std::string& s, std::size_t& i) {
  json_ws(s, i);
  Json j;
  if (i >= s.size()) return j;
  char c = s[i];
  if (c == '{') {
    j.kind = Json::Object; i++; json_ws(s, i);
    if (s[i] == '}') { i++; return j; }
    while (true) { json_ws(s, i); std::string k = json_str(s, i); json_ws(s, i); i++; Json v = json_parse(s, i); j.obj.push_back({k, v}); json_ws(s, i); if (s[i] == ',') { i++; continue; } i++; break; }
  } else if (c == '[') {
    j.kind = Json::Array; i++; json_ws(s, i);
    if (s[i] == ']') { i++; return j; }
    while (true) { j.arr.push_back(json_parse(s, i)); json_ws(s, i); if (s[i] == ',') { i++; continue; } i++; break; }
  } else if (c == '"') { j.kind = Json::String; j.str = json_str(s, i); }
  else if (c == 't') { j.kind = Json::Bool; j.b = true; i += 4; }
  else if (c == 'f') { j.kind = Json::Bool; j.b = false; i += 5; }
  else if (c == 'n') { i += 4; }
  else { std::size_t from = i; while (i < s.size() && std::strchr("+-0123456789.eE", s[i]) != nullptr) i++; j.kind = Json::Number; j.num = std::strtod(s.substr(from, i - from).c_str(), nullptr); }
  return j;
}
inline Json rd_J() { std::string s = rd_s(); std::size_t i = 0; return json_parse(s, i); }
inline void wr_J(const Json& j) {
  switch (j.kind) {
    case Json::Null: std::printf("null"); break;
    case Json::Bool: std::printf(j.b ? "true" : "false"); break;
    case Json::Number: wr_d(j.num); break;
    case Json::String: wr_s(j.str); break;
    case Json::Array: { std::putchar('['); for (std::size_t k = 0; k < j.arr.size(); k++) { if (k > 0) std::putchar(','); wr_J(j.arr[k]); } std::putchar(']'); break; }
    case Json::Object: { std::putchar('{'); for (std::size_t k = 0; k < j.obj.size(); k++) { if (k > 0) std::putchar(','); wr_s(j.obj[k].first); std::putchar(':'); wr_J(j.obj[k].second); } std::putchar('}'); break; }
  }
}
`;

/** Reader and writer, static methods inside Main. */
export const JAVA_JSON_IO = String.raw`    static Object rd_J(In in) { String s = in.nextString(); int[] at = { 0 }; return jsonParse(s, at); }
    static void jsonWs(String s, int[] at) { while (at[0] < s.length() && s.charAt(at[0]) <= ' ') at[0]++; }
    static String jsonStr(String s, int[] at) {
        StringBuilder b = new StringBuilder();
        at[0]++;
        while (s.charAt(at[0]) != '"') {
            char c = s.charAt(at[0]++);
            if (c != '\\') { b.append(c); continue; }
            char e = s.charAt(at[0]++);
            if (e == 'n') b.append('\n'); else if (e == 't') b.append('\t'); else if (e == 'r') b.append('\r'); else if (e == 'b') b.append('\b'); else if (e == 'f') b.append('\f');
            else if (e == 'u') { b.append((char) Integer.parseInt(s.substring(at[0], at[0] + 4), 16)); at[0] += 4; }
            else b.append(e);
        }
        at[0]++;
        return b.toString();
    }
    static Object jsonParse(String s, int[] at) {
        jsonWs(s, at);
        char c = s.charAt(at[0]);
        if (c == '{') {
            LinkedHashMap<String, Object> m = new LinkedHashMap<>();
            at[0]++; jsonWs(s, at);
            if (s.charAt(at[0]) == '}') { at[0]++; return m; }
            while (true) { jsonWs(s, at); String k = jsonStr(s, at); jsonWs(s, at); at[0]++; m.put(k, jsonParse(s, at)); jsonWs(s, at); if (s.charAt(at[0]) == ',') { at[0]++; continue; } at[0]++; break; }
            return m;
        }
        if (c == '[') {
            ArrayList<Object> a = new ArrayList<>();
            at[0]++; jsonWs(s, at);
            if (s.charAt(at[0]) == ']') { at[0]++; return a; }
            while (true) { a.add(jsonParse(s, at)); jsonWs(s, at); if (s.charAt(at[0]) == ',') { at[0]++; continue; } at[0]++; break; }
            return a;
        }
        if (c == '"') return jsonStr(s, at);
        if (c == 't') { at[0] += 4; return Boolean.TRUE; }
        if (c == 'f') { at[0] += 5; return Boolean.FALSE; }
        if (c == 'n') { at[0] += 4; return null; }
        int from = at[0];
        while (at[0] < s.length() && "+-0123456789.eE".indexOf(s.charAt(at[0])) >= 0) at[0]++;
        String t = s.substring(from, at[0]);
        if (t.indexOf('.') < 0 && t.indexOf('e') < 0 && t.indexOf('E') < 0) { try { return Long.parseLong(t); } catch (NumberFormatException x) { return Double.parseDouble(t); } }
        return Double.parseDouble(t);
    }
    static void w_J(StringBuilder b, Object v) {
        if (v == null) { b.append("null"); return; }
        if (v instanceof Boolean) { b.append(((Boolean) v) ? "true" : "false"); return; }
        if (v instanceof Double || v instanceof Float) {
            double d = ((Number) v).doubleValue();
            if (!Double.isNaN(d) && !Double.isInfinite(d) && d == Math.rint(d) && Math.abs(d) < 1e15) b.append((long) d); else w_d(b, d);
            return;
        }
        if (v instanceof Number) { b.append(((Number) v).longValue()); return; }
        if (v instanceof CharSequence || v instanceof Character) { w_s(b, v.toString()); return; }
        if (v instanceof Map) {
            b.append('{');
            boolean first = true;
            for (Map.Entry<?, ?> e : ((Map<?, ?>) v).entrySet()) { if (!first) b.append(','); first = false; w_s(b, String.valueOf(e.getKey())); b.append(':'); w_J(b, e.getValue()); }
            b.append('}');
            return;
        }
        if (v instanceof Iterable) {
            b.append('[');
            boolean first = true;
            for (Object x : (Iterable<?>) v) { if (!first) b.append(','); first = false; w_J(b, x); }
            b.append(']');
            return;
        }
        // Arrays without reflection (TeaVM): Object[] and the primitive arrays.
        if (v instanceof Object[]) { Object[] a = (Object[]) v; b.append('['); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); w_J(b, a[i]); } b.append(']'); return; }
        if (v instanceof int[]) { int[] a = (int[]) v; b.append('['); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(a[i]); } b.append(']'); return; }
        if (v instanceof long[]) { long[] a = (long[]) v; b.append('['); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(a[i]); } b.append(']'); return; }
        if (v instanceof double[]) { double[] a = (double[]) v; b.append('['); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); w_J(b, a[i]); } b.append(']'); return; }
        if (v instanceof boolean[]) { boolean[] a = (boolean[]) v; b.append('['); for (int i = 0; i < a.length; i++) { if (i > 0) b.append(','); b.append(a[i] ? "true" : "false"); } b.append(']'); return; }
        w_s(b, v.toString());
    }
`;
