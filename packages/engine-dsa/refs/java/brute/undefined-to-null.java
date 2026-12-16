import java.util.*;

class Solution {
    @SuppressWarnings("unchecked")
    private void write(StringBuilder b, Object v) {
        if (v == null) { b.append("null"); return; }
        if (v instanceof Boolean || v instanceof Number) { b.append(v); return; }
        if (v instanceof String) {
            b.append('"');
            for (char c : ((String) v).toCharArray()) { if (c == '"' || c == '\\') b.append('\\'); b.append(c); }
            b.append('"');
            return;
        }
        if (v instanceof List) {
            b.append('[');
            List<Object> l = (List<Object>) v;
            for (int i = 0; i < l.size(); i++) { if (i > 0) b.append(','); write(b, l.get(i)); }
            b.append(']');
            return;
        }
        b.append('{');
        boolean first = true;
        for (Map.Entry<String, Object> e : ((Map<String, Object>) v).entrySet()) {
            if (!first) b.append(',');
            first = false;
            write(b, e.getKey());
            b.append(':');
            write(b, e.getValue());
        }
        b.append('}');
    }

    private String text; private int at;

    private String readStr() {
        StringBuilder b = new StringBuilder();
        at++;
        while (text.charAt(at) != '"') {
            if (text.charAt(at) == '\\') at++;
            b.append(text.charAt(at++));
        }
        at++;
        return b.toString();
    }

    private Object read() {
        char c = text.charAt(at);
        if (c == '{') {
            LinkedHashMap<String, Object> m = new LinkedHashMap<>();
            at++;
            if (text.charAt(at) == '}') { at++; return m; }
            while (true) {
                String k = readStr();
                at++;
                m.put(k, read());
                if (text.charAt(at++) == '}') return m;
            }
        }
        if (c == '[') {
            List<Object> l = new ArrayList<>();
            at++;
            if (text.charAt(at) == ']') { at++; return l; }
            while (true) {
                l.add(read());
                if (text.charAt(at++) == ']') return l;
            }
        }
        if (c == '"') return readStr();
        if (text.startsWith("null", at)) { at += 4; return null; }
        if (text.startsWith("true", at)) { at += 4; return true; }
        if (text.startsWith("false", at)) { at += 5; return false; }
        int start = at;
        while (at < text.length() && "+-0123456789.eE".indexOf(text.charAt(at)) >= 0) at++;
        String n = text.substring(start, at);
        if (n.contains(".") || n.contains("e") || n.contains("E")) return Double.parseDouble(n);
        return Long.parseLong(n);
    }

    public Object solve(Object obj) {
        StringBuilder b = new StringBuilder();
        write(b, obj);
        text = b.toString().replace("\"<undefined>\"", "null");
        at = 0;
        return read();
    }
}
