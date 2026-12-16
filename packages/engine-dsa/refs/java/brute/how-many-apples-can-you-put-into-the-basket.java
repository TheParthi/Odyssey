class Solution {
    public int solve(int[] weight) {
        int n = weight.length, best = 0;
        for (int mask = 0; mask < (1 << n); mask++) {
            long total = 0; int count = 0;
            for (int i = 0; i < n; i++) if (((mask >> i) & 1) != 0) { total += weight[i]; count++; }
            if (total <= 5000 && count > best) best = count;
        }
        return best;
    }
}
