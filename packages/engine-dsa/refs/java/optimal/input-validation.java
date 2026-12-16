import java.util.*;

class Solution {
    public String solve(String text) {
        String t = text.strip();
        if (!t.matches("[+-]?[0-9]+")) return "Invalid";
        boolean neg = t.charAt(0) == '-';
        String digits = t.replaceFirst("^[+-]", "").replaceFirst("^0+(?=.)", "");
        if (digits.length() > 3) return "Invalid";
        int value = Integer.parseInt(digits) * (neg ? -1 : 1);
        if (value < -100 || value > 100) return "Invalid";
        return "Valid";
    }
}
