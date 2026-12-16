import java.util.*;

class Solution {
    public int solve(String s) {
        int n = s.length();
        int total = 0;
        for (int mask = 1; mask < (1 << n); mask++) {
            StringBuilder pick = new StringBuilder();
            for (int j = 0; j < n; j++) if (((mask >> j) & 1) == 1) pick.append(s.charAt(j));
            Set<Integer> sizes = new HashSet<>();
            for (int a = 0; a < pick.length(); a++) {
                int count = 0;
                for (int b = 0; b < pick.length(); b++) if (pick.charAt(b) == pick.charAt(a)) count++;
                sizes.add(count);
            }
            if (sizes.size() == 1) total++;
        }
        return total % 1000000007;
    }
}
