import java.util.*;

class Solution {
    public String solve(String s) {
        String best = s;
        int n = s.length();
        for (int k = 1; k <= n; k++) {
            String front = new StringBuilder(s.substring(0, k)).reverse() + s.substring(k);
            String back = s.substring(0, n - k) + new StringBuilder(s.substring(n - k)).reverse();
            if (front.compareTo(best) < 0) best = front;
            if (back.compareTo(best) < 0) best = back;
        }
        return best;
    }
}
