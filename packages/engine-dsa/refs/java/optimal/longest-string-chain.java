import java.util.*;

class Solution {
    public int solve(String[] words) {
        String[] w = words.clone();
        Arrays.sort(w, (x, y) -> x.length() - y.length());
        Map<String, Integer> best = new HashMap<>();
        int ans = 0;
        for (String word : w) {
            int len = 1;
            for (int k = 0; k < word.length(); k++) {
                String prev = word.substring(0, k) + word.substring(k + 1);
                Integer p = best.get(prev);
                if (p != null) len = Math.max(len, p + 1);
            }
            best.put(word, len);
            ans = Math.max(ans, len);
        }
        return ans;
    }
}
