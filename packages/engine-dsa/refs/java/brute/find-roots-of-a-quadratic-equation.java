import java.util.*;
import java.math.*;

class Solution {
    // JS toFixed(2): nearest hundredth of the exact value, ties to the larger one
    private static String toFixed2(double x) {
        long n = new BigDecimal(x).movePointRight(2).add(new BigDecimal("0.5")).setScale(0, RoundingMode.FLOOR).longValueExact();
        String sign = n < 0 || (n == 0 && x < 0) ? "-" : "";
        n = Math.abs(n);
        return sign + (n / 100) + "." + String.format("%02d", n % 100);
    }

    public String[] solve(int a, int b, int c) {
        double d = (double) b * b - 4.0 * a * c;
        List<String> out = new ArrayList<>();
        if (d >= 0) {
            double[] roots = new double[2];
            int[] signs = { 1, -1 };
            for (int k = 0; k < 2; k++) roots[k] = (-b + signs[k] * Math.sqrt(d)) / (2.0 * a);
            Arrays.sort(roots);
            for (double r : roots) {
                String t = toFixed2(r);
                out.add(t.equals("-0.00") ? "0.00" : t);
            }
        } else {
            String re = toFixed2(-b / (2.0 * a));
            String im = toFixed2(Math.sqrt(-d) / (2.0 * Math.abs(a)));
            String reText = re.equals("-0.00") ? "0.00" : re;
            out.add(reText + "+i" + im);
            out.add(reText + "-i" + im);
        }
        return out.toArray(new String[0]);
    }
}
