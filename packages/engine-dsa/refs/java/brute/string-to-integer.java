import java.util.*;

class Solution {
    public long solve(String s) {
        int start = 0;
        while (start < s.length() && Character.isWhitespace(s.charAt(start))) start++;
        String t = s.substring(start);
        int k = 0;
        if (!t.isEmpty() && (t.charAt(0) == '+' || t.charAt(0) == '-')) k = 1;
        StringBuilder sb = new StringBuilder();
        while (k < t.length() && t.charAt(k) >= '0' && t.charAt(k) <= '9') sb.append(t.charAt(k++));
        String digits = sb.toString().replaceFirst("^0+", "");
        if (digits.isEmpty()) return 0;
        boolean neg = t.charAt(0) == '-';
        if (digits.length() > 10) return neg ? -2147483648L : 2147483647L;
        long n = Long.parseLong(digits) * (neg ? -1 : 1);
        return Math.min(2147483647L, Math.max(-2147483648L, n));
    }
}
