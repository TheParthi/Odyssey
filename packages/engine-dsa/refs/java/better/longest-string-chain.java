import java.util.*;

class Solution {
    private static boolean isPred(String a, String b) {
        if (a.length() + 1 != b.length()) return false;
        for (int k = 0; k < b.length(); k++) if ((b.substring(0, k) + b.substring(k + 1)).equals(a)) return true;
        return false;
    }

    public int solve(String[] words) {
        String[] w = words.clone();
        Arrays.sort(w, (a, b) -> a.length() - b.length());
        int[] dp = new int[w.length];
        Arrays.fill(dp, 1);
        int ans = 1;
        for (int i = 0; i < w.length; i++) {
            for (int j = 0; j < i; j++) if (isPred(w[j], w[i])) dp[i] = Math.max(dp[i], dp[j] + 1);
            ans = Math.max(ans, dp[i]);
        }
        return ans;
    }
}
