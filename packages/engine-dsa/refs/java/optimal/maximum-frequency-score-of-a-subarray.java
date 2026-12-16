import java.util.*;

class Solution {
    private static final long MOD = 1000000007L;

    private long pw(long b, long e) {
        long r = 1;
        b %= MOD;
        while (e > 0) {
            if ((e & 1) == 1) r = r * b % MOD;
            b = b * b % MOD;
            e >>= 1;
        }
        return r;
    }

    public int solve(int[] nums, int k) {
        Map<Integer, Integer> count = new HashMap<>();
        long score = 0, best = 0;
        for (int i = 0; i < nums.length; i++) {
            if (i >= k) {
                int y = nums[i - k];
                int d = count.get(y);
                long loss = d == 1 ? y % MOD : (pw(y, d) - pw(y, d - 1) + MOD) % MOD;
                score = ((score - loss) % MOD + MOD) % MOD;
                if (d == 1) count.remove(y);
                else count.put(y, d - 1);
            }
            int x = nums[i];
            int c = count.getOrDefault(x, 0);
            long gain = c == 0 ? x % MOD : (pw(x, c + 1) - pw(x, c) + MOD) % MOD;
            score = (score + gain) % MOD;
            count.put(x, c + 1);
            if (i >= k - 1 && score > best) best = score;
        }
        return (int) best;
    }
}
