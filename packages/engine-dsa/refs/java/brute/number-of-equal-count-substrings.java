import java.util.*;

class Solution {
    public int solve(String s, int count) {
        int n = s.length(), answer = 0;
        for (int i = 0; i < n; i++) {
            for (int j = i; j < n; j++) {
                Map<Character, Integer> freq = new HashMap<>();
                for (int k = i; k <= j; k++) freq.merge(s.charAt(k), 1, Integer::sum);
                boolean ok = true;
                for (int c : freq.values()) if (c != count) ok = false;
                if (ok) answer++;
            }
        }
        return answer;
    }
}
