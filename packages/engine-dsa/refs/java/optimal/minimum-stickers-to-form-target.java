import java.util.*;

class Solution {
    public int solve(String[] stickers, String target) {
        int t = target.length();
        int full = (1 << t) - 1;
        int[] dp = new int[full + 1];
        Arrays.fill(dp, -1);
        dp[0] = 0;
        for (int mask = 0; mask < full; mask++) {
            if (dp[mask] == -1) continue;
            for (String st : stickers) {
                int cur = mask;
                for (char ch : st.toCharArray()) {
                    for (int i = 0; i < t; i++) {
                        if (target.charAt(i) == ch && ((cur >> i) & 1) == 0) { cur |= 1 << i; break; }
                    }
                }
                if (dp[cur] == -1 || dp[mask] + 1 < dp[cur]) dp[cur] = dp[mask] + 1;
            }
        }
        return dp[full];
    }
}
