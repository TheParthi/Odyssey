import java.util.*;

class Solution {
    public int solve(String s, int k) {
        int n = s.length(), answer = 0;
        for (int i = 0; i < n; i++) {
            for (int j = i; j < n; j++) {
                Map<Character, Integer> count = new HashMap<>();
                for (int p = i; p <= j; p++) count.merge(s.charAt(p), 1, Integer::sum);
                int most = 0;
                for (int c : count.values()) most = Math.max(most, c);
                if (most >= k) answer++;
            }
        }
        return answer;
    }
}
