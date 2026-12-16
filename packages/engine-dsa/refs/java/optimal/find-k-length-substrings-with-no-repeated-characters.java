import java.util.*;

class Solution {
    public int solve(String s, int k) {
        Map<Character, Integer> count = new HashMap<>();
        int left = 0, ans = 0;
        for (int right = 0; right < s.length(); right++) {
            char r = s.charAt(right);
            count.merge(r, 1, Integer::sum);
            while (count.get(r) > 1 || right - left + 1 > k) {
                char c = s.charAt(left);
                if (count.merge(c, -1, Integer::sum) == 0) count.remove(c);
                left++;
            }
            if (right - left + 1 == k) ans++;
        }
        return ans;
    }
}
