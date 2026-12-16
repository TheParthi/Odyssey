import java.util.*;

class Solution {
    public int solve(String s, int k) {
        int ans = 0;
        for (int i = 0; i + k <= s.length(); i++) {
            Set<Character> seen = new HashSet<>();
            for (int j = i; j < i + k; j++) {
                seen.add(s.charAt(j));
            }
            if (seen.size() == k) {
                ans++;
            }
        }
        return ans;
    }
}
