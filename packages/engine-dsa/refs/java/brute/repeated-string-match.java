import java.util.*;

class Solution {
    public int solve(String a, String b) {
        int limit = (b.length() + a.length() - 1) / a.length() + 1;
        for (int k = 1; k <= limit; k++) {
            String text = a.repeat(k);
            for (int start = 0; start + b.length() <= text.length(); start++)
                if (text.substring(start, start + b.length()).equals(b)) return k;
        }
        return -1;
    }
}
