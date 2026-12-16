import java.util.*;
import java.math.BigInteger;

class Solution {
    static String parseIntJs(String s) {
        int i = 0, n = s.length();
        while (i < n && Character.isWhitespace(s.charAt(i))) i++;
        boolean neg = false;
        if (i < n && (s.charAt(i) == '+' || s.charAt(i) == '-')) { neg = s.charAt(i) == '-'; i++; }
        int j = i;
        while (j < n && s.charAt(j) >= '0' && s.charAt(j) <= '9') j++;
        if (j == i) return null;
        BigInteger v = new BigInteger(s.substring(i, j));
        return (neg ? v.negate() : v).toString();
    }

    public String solve(String line) {
        String value = parseIntJs(line);
        String printed = value == null ? "NaN" : value;
        return printed;
    }
}
