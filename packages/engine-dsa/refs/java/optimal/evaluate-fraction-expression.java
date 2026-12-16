import java.util.*;
import java.util.regex.*;

class Solution {
    static long gcd(long x, long y) {
        return y == 0 ? x : gcd(y, x % y);
    }

    public String solve(String expression) {
        Matcher mt = Pattern.compile("[+-]?\\d+/\\d+").matcher(expression);
        long top = 0, bottom = 1;
        while (mt.find()) {
            String[] ab = mt.group().split("/");
            long a = Long.parseLong(ab[0].startsWith("+") ? ab[0].substring(1) : ab[0]);
            long b = Long.parseLong(ab[1]);
            long g = gcd(bottom, b);
            long common = bottom / g * b;
            top = top * (common / bottom) + a * (common / b);
            bottom = common;
            long h = gcd(Math.abs(top), bottom);
            top /= h;
            bottom /= h;
        }
        return top + "/" + bottom;
    }
}
