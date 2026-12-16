import java.util.*;

class Solution {
    public long solve(String s) {
        final long MAX = 2147483647L, MIN = -2147483648L;
        int i = 0;
        while (i < s.length() && s.charAt(i) == ' ') i++;
        long sign = 1;
        if (i < s.length() && (s.charAt(i) == '+' || s.charAt(i) == '-')) {
            if (s.charAt(i) == '-') sign = -1;
            i++;
        }
        long n = 0;
        while (i < s.length() && s.charAt(i) >= '0' && s.charAt(i) <= '9') {
            n = n * 10 + (s.charAt(i) - '0');
            if (sign * n > MAX) return MAX;
            if (sign * n < MIN) return MIN;
            i++;
        }
        return sign * n;
    }
}
