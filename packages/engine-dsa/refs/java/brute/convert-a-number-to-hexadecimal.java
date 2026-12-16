import java.util.*;

class Solution {
    public String solve(long num) {
        long u = num < 0 ? num + 4294967296L : num;
        String digits = "0123456789abcdef";
        StringBuilder out = new StringBuilder();
        long place = 268435456L;
        while (place >= 1) {
            int d = 0;
            while (u >= place) { u -= place; d++; }
            if (out.length() > 0 || d > 0 || place == 1) out.append(digits.charAt(d));
            place /= 16;
        }
        return out.toString();
    }
}
