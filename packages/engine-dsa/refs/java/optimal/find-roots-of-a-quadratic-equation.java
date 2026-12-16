import java.util.*;
import java.math.*;

class Solution {
    // JS toFixed(2): nearest hundredth of the exact value, ties to the larger one
    private static String show(double x) {
        long n = new BigDecimal(x).movePointRight(2).add(new BigDecimal("0.5")).setScale(0, RoundingMode.FLOOR).longValueExact();
        String sign = n < 0 ? "-" : "";
        n = Math.abs(n);
        return sign + (n / 100) + "." + String.format("%02d", n % 100);
    }
    public String[] solve(int a, int b, int c) {
        double d = (double) b * b - 4.0 * a * c;
        if (d < 0) {
            String re = show(-b / (2.0 * a));
            String im = show(Math.sqrt(-d) / (2.0 * Math.abs(a)));
            return new String[] { re + "+i" + im, re + "-i" + im };
        }
        double s = Math.sqrt(d);
        double small = a > 0 ? (-b - s) / (2.0 * a) : (-b + s) / (2.0 * a);
        double large = a > 0 ? (-b + s) / (2.0 * a) : (-b - s) / (2.0 * a);
        return new String[] { show(small), show(large) };
    }
}
