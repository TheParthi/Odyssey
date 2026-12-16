class Solution {
    public int solve(String road, int budget) {
        int n = road.length(), len = 0, left = budget, fixed = 0;
        int[] cnt = new int[n + 1];
        for (int i = 0; i < n; i++) {
            if (road.charAt(i) == 'x') len++;
            else if (len > 0) { cnt[len]++; len = 0; }
        }
        if (len > 0) cnt[len]++;
        for (int L = n; L >= 1 && left > 1; L--) {
            while (cnt[L] > 0 && left >= L + 1) { fixed += L; left -= L + 1; cnt[L]--; }
            if (cnt[L] > 0 && left > 1) { fixed += left - 1; left = 0; }
        }
        return fixed;
    }
}
