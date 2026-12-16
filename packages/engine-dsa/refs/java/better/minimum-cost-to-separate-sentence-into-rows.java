import java.util.*;

class Solution {
    private static final long INF = Long.MAX_VALUE / 4;
    private int[] lens;
    private int k;
    private long[] memo;

    public int solve(String sentence, int k) {
        this.k = k;
        String[] words = sentence.split(" ", -1);
        lens = new int[words.length];
        for (int i = 0; i < words.length; i++) lens[i] = words[i].length();
        memo = new long[lens.length];
        Arrays.fill(memo, -1);
        return (int) cut(0);
    }

    private long cut(int i) {
        if (memo[i] != -1) return memo[i];
        long best = INF;
        long len = -1;
        for (int j = i; j < lens.length; j++) {
            len += lens[j] + 1;
            if (len > k) break;
            if (j == lens.length - 1) {
                best = 0;
                break;
            }
            long sub = cut(j + 1);
            if (sub < INF) best = Math.min(best, (k - len) * (k - len) + sub);
        }
        memo[i] = best;
        return best;
    }
}
