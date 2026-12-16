import java.util.*;

class Solution {
    public String solve(int n) {
        if (n == 1) return "1";
        long rest = n;
        StringBuilder digits = new StringBuilder();
        for (int d = 9; d >= 2; d--) {
            while (rest % d == 0) { rest /= d; digits.append((char) ('0' + d)); }
        }
        if (rest != 1) return "-1";
        return digits.reverse().toString();
    }
}
