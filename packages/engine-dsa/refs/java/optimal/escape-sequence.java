import java.util.*;

class Solution {
    public String solve(String literal) {
        StringBuilder out = new StringBuilder();
        int i = 0, n = literal.length();
        while (i < n) {
            char c = literal.charAt(i);
            if (c == '"' || c < 0x20) throw new IllegalArgumentException("bad JSON string");
            if (c != '\\') { out.append(c); i++; continue; }
            if (i + 1 >= n) throw new IllegalArgumentException("bad escape");
            char e = literal.charAt(i + 1);
            i += 2;
            switch (e) {
                case '"': out.append('"'); break;
                case '\\': out.append('\\'); break;
                case '/': out.append('/'); break;
                case 'b': out.append('\b'); break;
                case 'f': out.append('\f'); break;
                case 'n': out.append('\n'); break;
                case 'r': out.append('\r'); break;
                case 't': out.append('\t'); break;
                case 'u':
                    if (i + 4 > n) throw new IllegalArgumentException("bad escape");
                    out.append((char) Integer.parseInt(literal.substring(i, i + 4), 16));
                    i += 4;
                    break;
                default: throw new IllegalArgumentException("bad escape");
            }
        }
        String printed = out.toString();
        return printed;
    }
}
