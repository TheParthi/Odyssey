import java.util.*;

class Solution {
    private long sumInts(long x, long y) {
        return x + y;
    }

    private String sumDecimals(double x, double y) {
        long cents = Math.round(x * 100) + Math.round(y * 100);
        String sign = cents < 0 ? "-" : "";
        long abs = Math.abs(cents);
        return sign + (abs / 100) + "." + String.format("%02d", abs % 100);
    }

    public String solve(String A, String B) {
        if (A.contains(".") || B.contains(".")) return sumDecimals(Double.parseDouble(A), Double.parseDouble(B));
        return String.valueOf(sumInts(Long.parseLong(A.trim()), Long.parseLong(B.trim())));
    }
}
