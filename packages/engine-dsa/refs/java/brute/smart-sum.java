import java.util.*;

class Solution {
    public String solve(String A, String B) {
        double total = Double.parseDouble(A) + Double.parseDouble(B);
        boolean isDecimal = A.contains(".") || B.contains(".");
        if (!isDecimal) return String.valueOf((long) total);
        return new java.math.BigDecimal(total).setScale(2, java.math.RoundingMode.HALF_UP).toPlainString();
    }
}
