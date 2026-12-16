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
        if (j == i) return "NaN";
        BigInteger v = new BigInteger(s.substring(i, j));
        return (neg ? v.negate() : v).toString();
    }

    public String solve(String stdin) {
        String[] lines = stdin.split("\n", -1);
        String name = lines[0];
        String age = lines.length > 1 ? parseIntJs(lines[1]) : "NaN";
        String printed = name + "\n" + age;
        return printed;
    }
}
