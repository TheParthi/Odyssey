import java.util.*;

class Solution {
    public int solve(String s) {
        Set<String> found = new HashSet<>();
        int n = s.length();
        for (int i = 0; i < n; i++) {
            for (int j = i + 1; j <= n; j++) {
                String sub = s.substring(i, j);
                int[] cnt = new int[10];
                for (int t = 0; t < sub.length(); t++) {
                    cnt[sub.charAt(t) - '0']++;
                }
                int first = 0;
                boolean equal = true;
                for (int c : cnt) {
                    if (c == 0) {
                        continue;
                    }
                    if (first == 0) {
                        first = c;
                    } else if (c != first) {
                        equal = false;
                        break;
                    }
                }
                if (equal) {
                    found.add(sub);
                }
            }
        }
        return found.size();
    }
}
