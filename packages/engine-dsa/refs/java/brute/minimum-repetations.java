import java.util.*;

class Solution {
    public int solve(String a, String b) {
        StringBuilder rep = new StringBuilder();
        int count = 0;
        while (rep.length() < b.length() + 2 * a.length()) {
            rep.append(a);
            count++;
            for (int p = 0; p + b.length() <= rep.length(); p++) {
                int k = 0;
                while (k < b.length() && rep.charAt(p + k) == b.charAt(k)) {
                    k++;
                }
                if (k == b.length()) {
                    return count;
                }
            }
        }
        return -1;
    }
}
